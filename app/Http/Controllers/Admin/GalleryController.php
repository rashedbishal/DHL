<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Visual\Gallery;
use App\Models\Visual\Image;
use App\Models\Visual\Video;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\Field;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** Gallery items are photos and videos; they are added and removed, not edited. */
class GalleryController extends Controller
{
    use ListsRecords, SavesContent;

    private const VIDEO_MAX_KB = 51200;

    /** Storage folder of each gallery, by gallery id. */
    private const FOLDERS = [
        1 => 'project-handover',
        2 => 'project-inauguration',
        3 => 'construction-images',
        4 => 'event-activity',
    ];

    private const META = [
        'title' => 'Gallery',
        'singular' => 'Gallery item',
        'description' => 'Photos and videos shown on the Gallery page.',
        'route' => 'admin.gallery',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $type = is_numeric($request->query('type')) ? (int) $request->query('type') : null;
        $search = Str::lower($this->search($request));
        $galleries = Gallery::query()->with(['images', 'videos'])->orderBy('id')->get();

        $items = $galleries
            ->when($type, fn ($all) => $all->where('id', $type))
            ->flatMap(fn (Gallery $gallery) => $gallery->images->map(fn (Image $image): array => $this->row('image', $image, $gallery))
                ->concat($gallery->videos->map(fn (Video $video): array => $this->row('video', $video, $gallery))))
            ->when($search !== '', fn ($rows) => $rows->filter(fn (array $row): bool => str_contains(Str::lower((string) $row['title']), $search)))
            ->sortByDesc('added')
            ->values();

        $page = LengthAwarePaginator::resolveCurrentPage();
        $paginator = new LengthAwarePaginator(
            $items->forPage($page, self::PER_PAGE)->map(fn (array $row): Model => (new class extends Model
            {
                protected $guarded = [];

                public $incrementing = false;

                protected $keyType = 'string';
            })->forceFill($row))->values(),
            $items->count(),
            self::PER_PAGE,
            $page,
            ['path' => $request->url(), 'query' => $request->query()],
        );

        return $this->listing($request, $paginator, self::META, [
            ['key' => 'image', 'label' => '', 'type' => 'image'],
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'kind', 'label' => 'Kind', 'type' => 'badge'],
            ['key' => 'gallery', 'label' => 'Gallery', 'type' => 'muted'],
        ], fn (Model $row): array => [
            'image' => $row->getAttribute('image'),
            'title' => $row->getAttribute('title'),
            'kind' => $row->getAttribute('kind'),
            'gallery' => $row->getAttribute('gallery'),
            'can_edit' => false,
        ], [[
            'name' => 'type',
            'label' => 'Galleries',
            'options' => $galleries->map(fn (Gallery $gallery): array => ['value' => $gallery->id, 'label' => $gallery->getAttribute('type')])->all(),
        ]]);
    }

    public function create(): Response
    {
        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Gallery item', 'description' => self::META['description'], 'index' => route('admin.gallery.index', absolute: false)],
            null,
            [['title' => 'New item', 'fields' => [
                Field::select('gallery_type', 'Gallery', Gallery::query()->orderBy('id')->pluck('type', 'id'), true),
                Field::select('media_type', 'Kind', [1 => 'Photo', 2 => 'Video'], true),
                Field::make('text', 'title', 'Title', 'gallery.title', true),
                Field::make('textarea', 'description', 'Description', 'gallery.description'),
                [...Field::image('gallery_content', 'Photo', 'gallery', ImageOptimizer::UPLOAD_KB, required: true), 'show_if' => ['media_type' => '1']],
                [...Field::make('video', 'gallery_content', 'Video (MP4, MOV or AVI)', required: true, max_kb: self::VIDEO_MAX_KB, accept: 'video/mp4,video/quicktime,video/x-msvideo'), 'show_if' => ['media_type' => '2']],
            ]]],
            ['gallery_type' => '', 'media_type' => '1', 'title' => '', 'description' => '', 'gallery_content' => null],
            route('admin.gallery.store', absolute: false),
        );
    }

    public function store(Request $request): RedirectResponse
    {
        $photo = $request->input('media_type') == '1';

        $request->validate([
            'gallery_type' => ['required', 'integer', Rule::exists('galleries', 'id')],
            'media_type' => ['required', 'in:1,2'],
            'title' => ['required', 'string', FieldLimits::max('gallery.title')],
            'description' => ['nullable', 'string', FieldLimits::max('gallery.description')],
            'gallery_content' => $photo
                ? ImageOptimizer::rules(true)
                : ['required', 'file', 'mimes:mp4,mov,avi', 'max:'.self::VIDEO_MAX_KB],
        ], [], ['gallery_type' => 'gallery', 'media_type' => 'kind', 'gallery_content' => 'file']);

        $saved = $this->attempt(function () use ($request, $photo): void {
            $gallery = Gallery::query()->findOrFail($request->integer('gallery_type'));
            $file = $request->file('gallery_content');
            $folder = ($photo ? 'gallery/' : 'video/').(self::FOLDERS[$gallery->id] ?? 'other');

            if ($photo) {
                $name = $this->storeImage($file, $folder, 'gallery');
                $item = new Image;
            } else {
                $name = uniqid().'.'.strtolower($file->getClientOriginalExtension());
                if (! $file->storeAs($folder, $name, 'public')) {
                    throw new \RuntimeException("Failed to store the video {$folder}/{$name}");
                }
                $item = new Video;
            }

            $item->setAttribute('path', $name);
            $item->setAttribute('title', $request->input('title'));
            $item->setAttribute('description', $request->input('description'));
            $item->gallery()->associate($gallery);
            $item->save();
        }, 'Added to the gallery.');

        return $saved ? to_route('admin.gallery.index') : back();
    }

    /** `$id` is "image-5" or "video-3": the two kinds have separate tables. */
    public function destroy(string $id): RedirectResponse
    {
        [$kind, $key] = explode('-', $id);
        $photo = $kind === 'image';
        $item = ($photo ? Image::query() : Video::query())
            ->where($photo ? 'imageable_type' : 'videoable_type', Gallery::class)
            ->findOrFail($key);

        $folder = self::FOLDERS[(int) $item->getAttribute($photo ? 'imageable_id' : 'videoable_id')] ?? 'other';
        $this->deleteFile(($photo ? 'gallery/' : 'video/').$folder, $item->getRawOriginal('path'));
        $item->delete();
        $this->toast('Removed from the gallery.');

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function row(string $kind, Image|Video $item, Gallery $gallery): array
    {
        return [
            'id' => "{$kind}-{$item->getKey()}",
            'image' => $kind === 'image' ? ['url' => $item->getAttribute('path')] : null,
            'title' => $item->getAttribute('title'),
            'kind' => $kind === 'image' ? 'Photo' : 'Video',
            'gallery' => $gallery->getAttribute('type'),
            'added' => $item->getAttribute('created_at')?->getTimestamp().'-'.str_pad((string) $item->getKey(), 12, '0', STR_PAD_LEFT),
        ];
    }
}
