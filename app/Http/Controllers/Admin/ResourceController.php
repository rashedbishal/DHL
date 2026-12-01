<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Cms\OptionSources;
use App\Cms\SeoFields;
use App\Http\Controllers\Controller;
use App\Models\Concerns\HasSeo;
use App\Models\Media;
use App\Models\SeoMeta;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Shared CRUD flow for CMS modules whose admin screens are generated from
 * field definitions. Subclasses describe the module (fields, columns, filters)
 * and may hook into persistence for relationships.
 *
 * @template TModel of Model
 */
abstract class ResourceController extends Controller
{
    /**
     * @return class-string<TModel>
     */
    abstract protected function model(): string;

    /**
     * Route name prefix, e.g. "admin.services".
     */
    abstract protected function routePrefix(): string;

    /**
     * @return array{title: string, singular: string, description?: string}
     */
    abstract protected function labels(): array;

    /**
     * Form layout: groups of fields.
     *
     * @param  TModel|null  $model
     * @return array<int, array{title: string, description?: string, fields: array<int, Field>}>
     */
    abstract protected function formGroups(?Model $model): array;

    /**
     * Index table columns.
     *
     * @return array<int, array{key: string, label: string, type?: string}>
     */
    abstract protected function columns(): array;

    /**
     * Index row values keyed by column.
     *
     * @param  TModel  $model
     * @return array<string, mixed>
     */
    abstract protected function row(Model $model): array;

    /**
     * Columns matched by the index search box.
     *
     * @return array<int, string>
     */
    protected function searchable(): array
    {
        return [];
    }

    /**
     * Select filters shown above the index table.
     *
     * @return array<int, array{name: string, label: string, options: array<int, array{value: string|int, label: string}>}>
     */
    protected function filters(): array
    {
        return [];
    }

    /**
     * @param  Builder<TModel>  $query
     */
    protected function applyFilters(Builder $query, Request $request): void
    {
        foreach ($this->filters() as $filter) {
            $value = $request->query($filter['name']);

            if (is_string($value) && $value !== '' && in_array($value, array_map('strval', array_column($filter['options'], 'value')), true)) {
                $query->where($filter['name'], $value);
            }
        }
    }

    /**
     * @param  Builder<TModel>  $query
     */
    protected function indexQuery(Builder $query): void
    {
        $query->latest('id');
    }

    /**
     * Current values for the edit form.
     *
     * @param  TModel  $model
     * @return array<string, mixed>
     */
    protected function formValues(Model $model): array
    {
        return collect($this->fields($model))
            ->mapWithKeys(fn (Field $field): array => [$field->name => $this->valueFor($model, $field)])
            ->all();
    }

    /**
     * @param  TModel  $model
     */
    protected function valueFor(Model $model, Field $field): mixed
    {
        $value = $model->getAttribute($field->name);

        return match (true) {
            $value instanceof \BackedEnum => $value->value,
            $value instanceof \DateTimeInterface => $field->type === 'date' ? $value->format('Y-m-d') : $value->format('Y-m-d\TH:i'),
            default => $value,
        };
    }

    /**
     * Persist validated, sanitized values. Override to handle relationships.
     *
     * @param  TModel  $model
     * @param  array<string, mixed>  $values
     */
    protected function persist(Model $model, array $values): void
    {
        $model->fill(Arr::only($values, $model->getFillable()));
        $model->save();
    }

    /**
     * Extra validation rules not expressible through field definitions.
     *
     * @param  TModel|null  $model
     * @return array<string, array<int, mixed>>
     */
    protected function extraRules(?Model $model): array
    {
        return [];
    }

    /**
     * Public URL for "view on site" links.
     *
     * @param  TModel  $model
     */
    protected function viewUrl(Model $model): ?string
    {
        return method_exists($model, 'publicPath') ? $model->publicPath() : null;
    }

    /**
     * Which generic actions the admin UI should offer.
     *
     * @return array{create: bool, delete: bool, row_link: string}
     */
    protected function capabilities(): array
    {
        return ['create' => true, 'delete' => true, 'row_link' => 'edit'];
    }

    /**
     * Inertia component used for the create/edit screen.
     */
    protected function formComponent(): string
    {
        return 'admin/resource/form';
    }

    /**
     * Extra props merged into the create/edit screen.
     *
     * @param  TModel|null  $model
     * @return array<string, mixed>
     */
    protected function extraFormProps(?Model $model): array
    {
        return [];
    }

    protected function perPage(): int
    {
        return 20;
    }

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $query = $this->model()::query();

        if ($search !== '' && $this->searchable() !== []) {
            $term = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function (Builder $inner) use ($term): void {
                foreach ($this->searchable() as $column) {
                    $inner->orWhere($column, 'like', $term);
                }
            });
        }

        $this->applyFilters($query, $request);
        $this->indexQuery($query);

        /** @var LengthAwarePaginator<int, TModel> $paginator */
        $paginator = $query->paginate($this->perPage())->withQueryString();

        return Inertia::render('admin/resource/index', [
            'resource' => $this->resourceMeta(),
            'columns' => $this->columns(),
            'filters' => $this->filters(),
            'query' => $request->only(['search', ...array_column($this->filters(), 'name')]),
            'rows' => [
                'data' => collect($paginator->items())->map(fn ($model): array => [
                    'id' => $model->getKey(),
                    'view_url' => $this->viewUrl($model),
                    'can_delete' => $this->canDelete($model),
                    ...$this->row($model),
                ])->all(),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'total' => $paginator->total(),
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                ],
                'links' => $paginator->linkCollection()->all(),
            ],
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(string $id): Response
    {
        return $this->form($this->findModel($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $model = new ($this->model());
        $this->save($request, $model);

        Inertia::flash('toast', ['type' => 'success', 'message' => $this->labels()['singular'].' created.']);

        return to_route($this->routePrefix().'.edit', $model->getKey());
    }

    public function update(Request $request, string $id): RedirectResponse
    {
        $this->save($request, $this->findModel($id));

        Inertia::flash('toast', ['type' => 'success', 'message' => $this->labels()['singular'].' saved.']);

        return back();
    }

    public function destroy(string $id): RedirectResponse
    {
        $model = $this->findModel($id);

        if (! $this->canDelete($model)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'This item cannot be deleted.']);

            return back();
        }

        try {
            DB::transaction(fn () => $model->delete());
        } catch (QueryException) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'This '.mb_strtolower($this->labels()['singular']).' is still used by other content. Reassign that content first.']);

            return back();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => $this->labels()['singular'].' deleted.']);

        return to_route($this->routePrefix().'.index');
    }

    /**
     * @param  TModel  $model
     */
    protected function canDelete(Model $model): bool
    {
        return true;
    }

    /**
     * @return TModel
     */
    protected function findModel(string $id): Model
    {
        return $this->model()::query()->findOrFail($id);
    }

    /**
     * @param  TModel|null  $model
     * @return array<int, Field>
     */
    protected function fields(?Model $model): array
    {
        return collect($this->formGroups($model))->flatMap(fn (array $group): array => $group['fields'])->all();
    }

    protected function hasSeo(): bool
    {
        return in_array(HasSeo::class, class_uses_recursive($this->model()), true);
    }

    /**
     * @param  TModel  $model
     */
    protected function save(Request $request, Model $model): void
    {
        $fields = $this->fields($model->exists ? $model : null);

        $rules = collect($fields)->flatMap(fn (Field $field): array => $field->rules(''))->all();
        foreach ($this->extraRules($model->exists ? $model : null) as $key => $extra) {
            $rules[$key] = [...($rules[$key] ?? []), ...$extra];
        }

        $attributes = collect($fields)->flatMap(fn (Field $field): array => $field->attributes(''))->all();

        if ($this->hasSeo()) {
            $rules = [...$rules, 'seo' => ['nullable', 'array'], ...SeoFields::rules()];
            $attributes = [...$attributes, ...SeoFields::attributes()];
        }

        $validated = $request->validate($rules, [], $attributes);

        $values = collect($fields)
            ->mapWithKeys(fn (Field $field): array => [$field->name => $field->sanitize($validated[$field->name] ?? null)])
            ->all();

        DB::transaction(function () use ($model, $values, $validated): void {
            $this->persist($model, $values);

            if ($this->hasSeo() && method_exists($model, 'saveSeo')) {
                $model->saveSeo(SeoFields::sanitize($validated['seo'] ?? []));
            }

            if (method_exists($model, 'syncMediaUsage')) {
                $model->syncMediaUsage();
            }
        });
    }

    /**
     * @param  TModel|null  $model
     */
    protected function form(?Model $model): Response
    {
        $groups = $this->formGroups($model);
        $fields = collect($groups)->flatMap(fn (array $group): array => $group['fields'])->all();
        $values = $model ? $this->formValues($model) : collect($fields)->mapWithKeys(fn (Field $field): array => [$field->name => $field->default ?? $field->sanitize(null)])->all();
        $seo = $this->hasSeo() ? SeoMeta::formData($model && method_exists($model, 'seo') ? $model->seo()->first() : null) : null;

        $mediaIds = collect($fields)->flatMap(fn (Field $field): array => $field->mediaIds($values[$field->name] ?? null));

        if ($seo && $seo['og_image_id']) {
            $mediaIds->push($seo['og_image_id']);
        }

        $sources = OptionSources::referencedBy($fields);

        return Inertia::render($this->formComponent(), [
            ...$this->extraFormProps($model),
            'resource' => $this->resourceMeta(),
            'item' => $model ? [
                'id' => $model->getKey(),
                'title' => $this->itemTitle($model),
                'view_url' => $this->viewUrl($model),
                'can_delete' => $this->canDelete($model),
            ] : null,
            'groups' => $groups,
            'values' => $values,
            'seo' => $seo,
            'seoFields' => $this->hasSeo() ? SeoFields::fields() : null,
            'sources' => OptionSources::resolve($sources),
            'media' => Media::query()->whereIn('id', $mediaIds->filter()->unique()->values())->get()
                ->mapWithKeys(fn (Media $media): array => [$media->id => $media->toPayload()]),
        ]);
    }

    /**
     * @param  TModel  $model
     */
    protected function itemTitle(Model $model): string
    {
        foreach (['title', 'name', 'question', 'author_name', 'label', 'from_path'] as $attribute) {
            if ($model->getAttribute($attribute)) {
                return (string) $model->getAttribute($attribute);
            }
        }

        return '#'.$model->getKey();
    }

    /**
     * @return array<string, mixed>
     */
    protected function resourceMeta(): array
    {
        $capabilities = $this->capabilities();

        return [
            ...$this->labels(),
            'capabilities' => $capabilities,
            'routes' => [
                'index' => route($this->routePrefix().'.index', absolute: false),
                'create' => $capabilities['create'] ? route($this->routePrefix().'.create', absolute: false) : null,
                'base' => route($this->routePrefix().'.index', absolute: false),
            ],
        ];
    }
}
