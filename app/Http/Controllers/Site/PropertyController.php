<?php

namespace App\Http\Controllers\Site;

use App\Enums\ListingType;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Site\Concerns\ListingSeo;
use App\Http\Resources\PropertyCardResource;
use App\Http\Resources\PropertyResource;
use App\Models\Location;
use App\Models\Property;
use App\Models\PropertyType;
use App\Services\PropertySearch;
use App\Services\Seo\SeoBuilder;
use App\Services\Seo\StructuredData;
use App\Support\Markdown;
use App\Support\Settings\SettingsRepository;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PropertyController extends Controller
{
    use ListingSeo;

    public function __construct(private PropertySearch $search, private SettingsRepository $settings) {}

    public function index(Request $request): Response
    {
        return $this->listing($request, [
            'title' => 'Properties for sale and rent',
            'heading' => 'All properties',
            'path' => '/properties',
        ]);
    }

    public function buy(Request $request): Response
    {
        return $this->listing($request, [
            'title' => 'Properties for sale',
            'heading' => 'Properties for sale',
            'path' => '/buy',
            'listing' => ListingType::Sale->value,
        ]);
    }

    public function rent(Request $request): Response
    {
        return $this->listing($request, [
            'title' => 'Properties for rent',
            'heading' => 'Properties for rent',
            'path' => '/rent',
            'listing' => ListingType::Rent->value,
        ]);
    }

    public function type(Request $request, string $slug): Response
    {
        $type = PropertyType::query()->where('slug', $slug)->with(['seo.ogImage', 'image'])->firstOrFail();

        return $this->listing($request, [
            'title' => $type->name,
            'heading' => $type->name,
            'intro' => $type->description,
            'path' => $type->publicPath(),
            'type' => $type->slug,
            'meta' => $type->seo,
            'image' => $type->image,
            'crumb' => ['name' => $type->name, 'url' => $type->publicPath()],
        ]);
    }

    public function show(Property $property): Response
    {
        abort_unless($property->is_published, 404);

        $property->load([
            'thumbnail', 'images', 'video', 'floorPlans.media', 'specifications', 'amenities',
            'propertyType', 'location.parent.parent', 'project', 'seo.ogImage',
        ]);

        $related = Property::query()
            ->published()
            ->whereKeyNot($property->id)
            ->where(fn ($query) => $query
                ->where('location_id', $property->location_id)
                ->orWhere('property_type_id', $property->property_type_id))
            ->orderByRaw('CASE WHEN location_id = ? THEN 0 ELSE 1 END', [$property->location_id])
            ->latest('published_at')
            ->with(PropertySearch::CARD_RELATIONS)
            ->limit(3)
            ->get();

        $breadcrumbs = [
            ['name' => 'Home', 'url' => '/'],
            $property->listing_type === ListingType::Rent ? ['name' => 'Rent', 'url' => '/rent'] : ['name' => 'Buy', 'url' => '/buy'],
            ['name' => $property->location->name, 'url' => $property->location->publicPath()],
            ['name' => $property->title, 'url' => $property->publicPath()],
        ];

        $seo = SeoBuilder::make($property->title.' — '.$property->location->name)
            ->description($property->short_description ?: Markdown::excerpt($property->description))
            ->canonical(url()->to($property->publicPath()))
            ->image($property->thumbnail, $property->title)
            ->withMeta($property->seo)
            ->breadcrumbs($breadcrumbs)
            ->schema(StructuredData::propertyListing($property));

        return Inertia::render('public/properties/show', [
            'property' => (new PropertyResource($property))->resolve(),
            'related' => PropertyCardResource::collection($related)->resolve(),
            'seo' => $seo->toArray(),
        ]);
    }

    /**
     * @param  array{title: string, heading: string, path: string, intro?: string|null, listing?: string, type?: string, meta?: mixed, image?: mixed, crumb?: array{name: string, url: string}}  $context
     */
    private function listing(Request $request, array $context): Response
    {
        $filters = $this->filters($request);
        $filters = array_filter([
            ...$filters,
            'listing' => $context['listing'] ?? ($filters['listing'] ?? null),
            'type' => $context['type'] ?? ($filters['type'] ?? null),
        ], fn (mixed $value): bool => $value !== null);

        $paginator = $this->search->paginate($filters, (int) $this->settings->get('listings_per_page', 12));

        $breadcrumbs = [['name' => 'Home', 'url' => '/'], $context['crumb'] ?? ['name' => $context['heading'], 'url' => $context['path']]];

        $seo = SeoBuilder::make($context['title'])
            ->description($context['intro'] ?? 'Browse '.mb_strtolower($context['heading']).' from '.$this->settings->get('site_name').'.')
            ->image($context['image'] ?? null)
            ->withMeta($context['meta'] ?? null)
            ->breadcrumbs($breadcrumbs)
            ->schema(StructuredData::webPage($context['title'], null, 'CollectionPage'));

        $this->applyListingSeo($seo, $request, $paginator, $context['path'], $context['title']);

        return Inertia::render('public/properties/index', [
            'heading' => $context['heading'],
            'intro' => $context['intro'] ?? null,
            'basePath' => $context['path'],
            'lockedFilters' => array_keys(array_filter(['listing' => $context['listing'] ?? null, 'type' => $context['type'] ?? null])),
            'filters' => $filters,
            'properties' => [
                'data' => PropertyCardResource::collection($paginator->items())->resolve(),
                'meta' => ['current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage(), 'total' => $paginator->total()],
                'links' => $paginator->linkCollection()->all(),
            ],
            'options' => $this->filterOptions(),
            'seo' => $seo->toArray(),
        ]);
    }

    /**
     * Valid filters only; invalid values are silently ignored on public search pages.
     *
     * @return array<string, mixed>
     */
    private function filters(Request $request): array
    {
        $validator = Validator::make($request->query(), [
            'q' => ['nullable', 'string', 'max:100'],
            'listing' => ['nullable', Rule::enum(ListingType::class)],
            'type' => ['nullable', 'string', 'max:190', 'alpha_dash'],
            'location' => ['nullable', 'string', 'max:190', 'alpha_dash'],
            'min_price' => ['nullable', 'numeric', 'min:0'],
            'max_price' => ['nullable', 'numeric', 'min:0'],
            'beds' => ['nullable', 'integer', 'between:1,20'],
            'baths' => ['nullable', 'integer', 'between:1,20'],
            'sort' => ['nullable', Rule::in(array_keys(PropertySearch::SORTS))],
        ]);

        return array_filter($validator->valid(), fn (mixed $value): bool => $value !== null && $value !== '' && ! is_array($value));
    }

    /**
     * @return array<string, mixed>
     */
    private function filterOptions(): array
    {
        return [
            'types' => PropertyType::query()->orderBy('sort_order')->orderBy('name')->get(['name', 'slug'])
                ->map(fn (PropertyType $type): array => ['value' => $type->slug, 'label' => $type->name])->all(),
            'locations' => Location::query()->whereIn('type', ['city', 'area'])->orderBy('name')->get(['name', 'slug'])
                ->map(fn (Location $location): array => ['value' => $location->slug, 'label' => $location->name])->all(),
            'sorts' => collect(PropertySearch::SORTS)->map(fn (string $label, string $value): array => ['value' => $value, 'label' => $label])->values()->all(),
        ];
    }
}
