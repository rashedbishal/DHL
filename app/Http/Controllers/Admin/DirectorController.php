<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Config\Director;
use App\Models\Config\PageContent;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class DirectorController extends Controller
{
    use ListsRecords, SavesContent;

    public const PAGE_KEY = 'directors_page';

    private const META = [
        'title' => 'Directors',
        'singular' => 'Director',
        'description' => 'The people on the Directors page, in display order.',
        'route' => 'admin.directors',
    ];

    private const FIELDS = ['name', 'position', 'bio', 'full_bio', 'education', 'experience', 'achievements', 'email', 'phone', 'linkedin'];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $directors = Director::query()
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $directors, self::META, [
            ['key' => 'image', 'label' => '', 'type' => 'image'],
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'position', 'label' => 'Position', 'type' => 'muted'],
            ['key' => 'order', 'label' => 'Order', 'type' => 'number'],
        ], fn (Director $director): array => [
            'image' => $director->imageUrl() ? ['url' => $director->imageUrl()] : null,
            'view_url' => '/directors/'.$director->id,
            'name' => $director->name,
            'position' => $director->position,
            'order' => $director->sort_order,
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(Director::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $this->validateDirector($request);
        $director = new Director;

        return $this->attempt(fn () => $this->persist($request, $director), 'Director added.')
            ? to_route('admin.directors.edit', $director->id)
            : back();
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $director = Director::query()->findOrFail($id);
        $this->validateDirector($request);
        $this->attempt(fn () => $this->persist($request, $director), 'Director saved.');

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        $director = Director::query()->findOrFail($id);
        $this->deleteFile('directors', $director->image);
        $director->delete();
        $this->toast('Director deleted.');

        return $this->afterDelete('admin.directors');
    }

    public function editPage(): Response
    {
        $content = PageContent::get(self::PAGE_KEY);

        return $this->editor(
            ['title' => 'Directors page text', 'singular' => 'Directors page', 'index' => null],
            ['id' => self::PAGE_KEY, 'title' => 'Directors page text'],
            [['title' => 'Banner', 'fields' => [
                Field::make('text', 'headline', 'Headline', 'services.heading', true),
                Field::make('textarea', 'intro', 'Introduction', 'services.text'),
            ]]],
            ['headline' => (string) ($content['headline'] ?? ''), 'intro' => (string) ($content['intro'] ?? '')],
            route('admin.directors-page.update', absolute: false),
        );
    }

    public function updatePage(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'headline' => ['required', 'string', FieldLimits::max('services.heading')],
            'intro' => ['nullable', 'string', FieldLimits::max('services.text')],
        ]);

        $this->attempt(fn () => PageContent::updateOrCreate(['key' => self::PAGE_KEY], ['content' => $validated]), 'Saved.');

        return back();
    }

    private function validateDirector(Request $request): void
    {
        $request->validate([
            'name' => ['required', 'string', FieldLimits::max('director.name')],
            'position' => ['required', 'string', FieldLimits::max('director.position')],
            'bio' => ['nullable', 'string', FieldLimits::max('director.bio')],
            'full_bio' => ['nullable', 'string', FieldLimits::max('director.full_bio')],
            'education' => ['nullable', 'string', FieldLimits::max('director.list')],
            'experience' => ['nullable', 'string', FieldLimits::max('director.list')],
            'achievements' => ['nullable', 'string', FieldLimits::max('director.list')],
            'email' => ['nullable', 'email', FieldLimits::max('director.link')],
            'phone' => ['nullable', 'string', FieldLimits::max('director.phone')],
            'linkedin' => ['nullable', 'url:http,https', FieldLimits::max('director.link')],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'image' => ImageOptimizer::rules(),
        ]);
    }

    private function persist(Request $request, Director $director): void
    {
        $director->fill($request->only(self::FIELDS));
        $director->sort_order = $request->integer('sort_order');
        $previous = $director->image;

        if ($file = $request->file('image')) {
            $director->image = $this->storeImage($file, 'directors', 'director', 900);
        }

        $director->save();

        if ($request->hasFile('image')) {
            $this->deleteFile('directors', $previous);
        }
    }

    private function form(?Director $director): Response
    {
        $values = ['sort_order' => $director->sort_order ?? 0, 'image' => null];

        foreach (self::FIELDS as $key) {
            $values[$key] = (string) $director?->getAttribute($key);
        }

        $lines = fn (string $name, string $label): array => Field::make('textarea', $name, $label.', one per line', 'director.list');

        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Director', 'description' => self::META['description'], 'index' => route('admin.directors.index', absolute: false)],
            $director ? ['id' => $director->id, 'title' => $director->name, 'can_delete' => true, 'view_url' => '/directors/'.$director->id] : null,
            [
                ['title' => 'Director', 'fields' => [
                    Field::make('text', 'name', 'Name', 'director.name', true),
                    Field::make('text', 'position', 'Position', 'director.position', true),
                    Field::image('image', 'Photo', 'director', ImageOptimizer::UPLOAD_KB, $director?->imageUrl()),
                    Field::make('number', 'sort_order', 'Display order (lowest first)', min_value: 0),
                    Field::make('textarea', 'bio', 'Short introduction', 'director.bio'),
                ]],
                ['title' => 'Profile page', 'fields' => [
                    Field::make('textarea', 'full_bio', 'Biography', 'director.full_bio'),
                    $lines('education', 'Education'),
                    $lines('experience', 'Experience'),
                    $lines('achievements', 'Achievements'),
                ]],
                ['title' => 'Contact', 'fields' => [
                    Field::make('email', 'email', 'Email', 'director.link'),
                    Field::make('text', 'phone', 'Phone', 'director.phone'),
                    Field::make('url', 'linkedin', 'LinkedIn link', 'director.link', absolute: true),
                ]],
            ],
            $values,
            $director ? null : route('admin.directors.store', absolute: false),
        );
    }
}
