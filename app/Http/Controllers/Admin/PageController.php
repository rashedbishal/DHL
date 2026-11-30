<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Cms\OptionSources;
use App\Cms\SectionRegistry;
use App\Cms\SeoFields;
use App\Models\Media;
use App\Models\Page;
use App\Models\PageSection;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * CMS pages (including the homepage), composed of ordered content sections.
 *
 * @extends ResourceController<Page>
 */
class PageController extends ResourceController
{
    /**
     * Slugs used by built-in routes, which CMS pages must not shadow.
     *
     * @var array<int, string>
     */
    public const RESERVED_SLUGS = [
        'admin', 'api', 'blog', 'buy', 'rent', 'properties', 'projects', 'services', 'locations', 'inquiries',
        'login', 'logout', 'forgot-password', 'reset-password', 'email', 'user', 'two-factor-challenge',
        'settings', 'storage', 'build', 'up', 'sitemap', 'sitemap.xml', 'robots.txt', 'home', 'search',
    ];

    public function __construct(private SectionRegistry $registry) {}

    protected function model(): string
    {
        return Page::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.pages';
    }

    protected function labels(): array
    {
        return ['title' => 'Pages', 'singular' => 'Page', 'description' => 'The homepage and all other content pages, built from reorderable sections.'];
    }

    protected function formComponent(): string
    {
        return 'admin/pages/form';
    }

    protected function formGroups(?Model $model): array
    {
        $fields = [Field::text('title', 'Title')->required()->max(200)->help('Used as the page heading (H1) and default SEO title.')];

        if (! $model?->is_homepage) {
            $fields[] = SlugField::make('pages', $model)->withRules([Rule::notIn(self::RESERVED_SLUGS)]);
        }

        return [[
            'title' => 'Page',
            'fields' => [
                ...$fields,
                Field::boolean('is_published', 'Published'),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function findModel(string $id): Model
    {
        return Page::query()->with('sections')->findOrFail($id);
    }

    protected function canDelete(Model $model): bool
    {
        return ! $model->is_homepage;
    }

    protected function viewUrl(Model $model): ?string
    {
        return $model->is_homepage ? '/' : $model->publicPath();
    }

    protected function extraFormProps(?Model $model): array
    {
        $sections = $model !== null ? $model->sections : collect();
        $catalogue = $this->registry->catalogue();
        $sectionFields = collect($catalogue)->flatMap(fn (array $definition): array => $definition['fields'])->all();
        $mediaIds = $sections->flatMap(fn (PageSection $section): array => $this->registry->mediaIds($section->type, $section->data ?? []));

        return [
            'isHomepage' => (bool) $model?->is_homepage,
            'sections' => $sections->filter(fn (PageSection $section): bool => $this->registry->has($section->type))->map(fn (PageSection $section): array => [
                'id' => $section->id,
                'type' => $section->type,
                'name' => $section->name,
                'is_enabled' => $section->is_enabled,
                'data' => $this->registry->sanitize($section->type, $section->data ?? []),
            ])->values()->all(),
            'catalogue' => $catalogue,
            'sectionSources' => OptionSources::resolve(OptionSources::referencedBy($sectionFields)),
            'sectionMedia' => Media::query()->whereIn('id', $mediaIds->unique()->values())->get()
                ->mapWithKeys(fn (Media $media): array => [$media->id => $media->toPayload()]),
        ];
    }

    protected function save(Request $request, Model $model): void
    {
        $fields = $this->fields($model->exists ? $model : null);
        $rules = collect($fields)->flatMap(fn (Field $field): array => $field->rules(''))->all();

        $rules = [
            ...$rules,
            'seo' => ['nullable', 'array'],
            ...SeoFields::rules(),
            'sections' => ['present', 'array', 'max:40'],
            'sections.*.id' => ['nullable', 'integer'],
            'sections.*.type' => ['required', 'string', Rule::in(array_keys($this->registry->all()))],
            'sections.*.name' => ['nullable', 'string', 'max:120'],
            'sections.*.is_enabled' => ['boolean'],
            'sections.*.data' => ['nullable', 'array'],
        ];

        $attributes = [
            ...collect($fields)->flatMap(fn (Field $field): array => $field->attributes(''))->all(),
            ...SeoFields::attributes(),
            'sections.*.type' => 'section type',
        ];

        foreach ((array) $request->input('sections', []) as $index => $section) {
            $type = is_array($section) ? ($section['type'] ?? null) : null;

            if (is_string($type) && $this->registry->has($type)) {
                $rules = [...$rules, ...$this->registry->rules($type, "sections.{$index}.data")];
                $attributes = [...$attributes, ...$this->registry->attributes($type, "sections.{$index}.data")];
            }
        }

        $validated = $request->validate($rules, [], $attributes);
        $values = collect($fields)->mapWithKeys(fn (Field $field): array => [$field->name => $field->sanitize($validated[$field->name] ?? null)])->all();

        DB::transaction(function () use ($model, $values, $validated): void {
            $this->persist($model, $values);
            $model->saveSeo(SeoFields::sanitize($validated['seo'] ?? []));
            $this->syncSections($model, $validated['sections']);
        });
    }

    /**
     * Create, update, reorder and remove the page's sections to match the submitted list.
     *
     * @param  array<int, array<string, mixed>>  $submitted
     */
    private function syncSections(Page $page, array $submitted): void
    {
        $existing = $page->sections()->get()->keyBy('id');
        $keep = [];

        foreach ($submitted as $index => $input) {
            $section = isset($input['id']) ? $existing->get((int) $input['id']) : null;
            $section ??= new PageSection(['type' => $input['type']]);

            $section->fill([
                'type' => $section->exists ? $section->type : $input['type'],
                'name' => $input['name'] ?? null,
                'is_enabled' => (bool) ($input['is_enabled'] ?? true),
                'sort_order' => $index,
            ]);
            $section->data = $this->registry->sanitize($section->type, $input['data'] ?? []);
            $section->page()->associate($page);
            $section->save();
            $section->syncMediaUsage();

            $keep[] = $section->id;
        }

        $existing->except($keep)->each(fn (PageSection $section) => $section->delete());
    }

    protected function columns(): array
    {
        return [
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'path', 'label' => 'URL', 'type' => 'muted'],
            ['key' => 'sections_count', 'label' => 'Sections', 'type' => 'number'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return [
            'title' => $model->is_homepage ? $model->title.' (Homepage)' : $model->title,
            'path' => $model->is_homepage ? '/' : $model->publicPath(),
            'sections_count' => $model->sections_count,
            'is_published' => $model->is_published,
        ];
    }

    protected function searchable(): array
    {
        return ['title', 'slug'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->withCount('sections')->orderByDesc('is_homepage')->orderBy('sort_order')->orderBy('title');
    }
}
