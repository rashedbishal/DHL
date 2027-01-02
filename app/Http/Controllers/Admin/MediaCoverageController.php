<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Releases\MediaCoverage;
use App\Models\Visual\Image;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Response;

class MediaCoverageController extends Controller
{
    use ListsRecords, SavesContent;

    private const META = [
        'title' => 'Media coverage',
        'singular' => 'Article',
        'description' => 'News and press coverage, shown on the Media page.',
        'route' => 'admin.media-coverage',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $items = MediaCoverage::query()
            ->with('image')
            ->when($search !== '', fn ($query) => $query->where('media_title', 'like', "%{$search}%"))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $items, self::META, [
            ['key' => 'image', 'label' => '', 'type' => 'image'],
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'kind', 'label' => 'Type', 'type' => 'badge'],
            ['key' => 'featured', 'label' => 'Featured', 'type' => 'boolean'],
        ], fn (MediaCoverage $item): array => [
            'image' => $item->image ? ['url' => $item->image->getAttribute('path')] : null,
            'title' => $item->getAttribute('media_title'),
            'kind' => $item->getAttribute('media_type'),
            'featured' => (bool) $item->getAttribute('isFeatured'),
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(MediaCoverage::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $this->validateItem($request, true);
        $item = new MediaCoverage;

        return $this->attempt(fn () => $this->persist($request, $item), 'Article added.')
            ? to_route('admin.media-coverage.edit', $item->id)
            : back();
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $item = MediaCoverage::query()->findOrFail($id);
        $this->validateItem($request, false);
        $this->attempt(fn () => $this->persist($request, $item), 'Article saved.');

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        $item = MediaCoverage::query()->findOrFail($id);

        DB::transaction(function () use ($item): void {
            $this->deleteFile('media', $item->image?->getRawOriginal('path'));
            $item->delete();
        });
        $this->toast('Article deleted.');

        return $this->afterDelete('admin.media-coverage');
    }

    private function validateItem(Request $request, bool $new): void
    {
        $request->validate([
            'media_title' => ['required', 'string', FieldLimits::max('media.title')],
            'media_type' => ['required', 'string', FieldLimits::max('media.type')],
            'news_hyperlink' => ['required', 'string', 'url', FieldLimits::max('media.link')],
            'isFeatured' => ['nullable', 'boolean'],
            'image' => ImageOptimizer::rules($new),
        ], [
            'news_hyperlink.url' => 'Please enter a valid URL (e.g. https://example.com/article).',
        ], ['media_title' => 'title', 'media_type' => 'type', 'news_hyperlink' => 'link']);
    }

    private function persist(Request $request, MediaCoverage $item): void
    {
        DB::transaction(function () use ($request, $item): void {
            $featured = $request->boolean('isFeatured');

            // Only one article is featured at a time.
            if ($featured) {
                MediaCoverage::query()->where('isFeatured', true)->whereKeyNot($item->id ?? 0)->update(['isFeatured' => false]);
            }

            foreach (['media_title', 'media_type', 'news_hyperlink'] as $key) {
                $item->setAttribute($key, $request->input($key));
            }
            $item->setAttribute('isFeatured', $featured);
            $item->save();

            if ($file = $request->file('image')) {
                $image = $item->image()->first() ?? new Image;
                $previous = $image->getRawOriginal('path');

                $image->setAttribute('path', $this->storeImage($file, 'media', 'media', 1200));
                $image->mediaCoverage()->associate($item);
                $image->save();

                $this->deleteFile('media', $previous);
            }
        });
    }

    private function form(?MediaCoverage $item): Response
    {
        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Article', 'description' => self::META['description'], 'index' => route('admin.media-coverage.index', absolute: false)],
            $item ? ['id' => $item->id, 'title' => $item->getAttribute('media_title'), 'can_delete' => true] : null,
            [['title' => 'Article', 'fields' => [
                Field::make('text', 'media_title', 'Title', 'media.title', true),
                Field::make('text', 'media_type', 'Type', 'media.type', true, placeholder: 'e.g. Newspaper'),
                Field::make('url', 'news_hyperlink', 'Link to the article', 'media.link', true, absolute: true),
                Field::make('boolean', 'isFeatured', 'Featured (replaces the current featured article)'),
                Field::image('image', $item ? 'Replace image' : 'Image', 'media', ImageOptimizer::UPLOAD_KB, $item?->image?->getAttribute('path'), ! $item),
            ]]],
            [
                'media_title' => (string) $item?->getAttribute('media_title'),
                'media_type' => (string) $item?->getAttribute('media_type'),
                'news_hyperlink' => (string) $item?->getAttribute('news_hyperlink'),
                'isFeatured' => (bool) $item?->getAttribute('isFeatured'),
                'image' => null,
            ],
            $item ? null : route('admin.media-coverage.store', absolute: false),
        );
    }
}
