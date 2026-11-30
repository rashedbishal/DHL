<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Site\Concerns\ListingSeo;
use App\Http\Resources\PropertyCardResource;
use App\Models\Location;
use App\Services\PropertySearch;
use App\Services\Seo\SeoBuilder;
use App\Services\Seo\StructuredData;
use App\Support\Settings\SettingsRepository;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LocationController extends Controller
{
    use ListingSeo;

    public function __construct(private PropertySearch $search, private SettingsRepository $settings) {}

    public function index(): Response
    {
        $locations = Location::query()
            ->whereIn('type', ['city', 'area'])
            ->with(['image', 'parent'])
            ->orderByDesc('is_featured')->orderBy('sort_order')->orderBy('name')
            ->get();

        $breadcrumbs = [['name' => 'Home', 'url' => '/'], ['name' => 'Locations', 'url' => '/locations']];
        $counts = Location::publishedPropertyCounts();

        return Inertia::render('public/locations/index', [
            'locations' => $locations->map(fn (Location $location): array => [
                'id' => $location->id,
                'name' => $location->name,
                'parent' => $location->parent?->name,
                'url' => $location->publicPath(),
                'properties_count' => $counts[$location->id] ?? 0,
                'image' => $location->image?->toPayload($location->name),
            ])->all(),
            'seo' => SeoBuilder::make('Locations')
                ->description('Explore properties by city and neighbourhood with '.$this->settings->get('site_name').'.')
                ->canonical(url()->to('/locations'))
                ->breadcrumbs($breadcrumbs)
                ->schema(StructuredData::webPage('Locations', null, 'CollectionPage'))
                ->toArray(),
        ]);
    }

    public function show(Request $request, Location $location): Response
    {
        $location->load(['image', 'parent.parent', 'seo.ogImage']);
        $children = $location->children()->with('image')->orderBy('sort_order')->orderBy('name')->get();
        $counts = Location::publishedPropertyCounts();

        $paginator = $this->search->paginate(
            ['location' => $location->slug, 'sort' => $request->query('sort') === null ? null : (string) $request->query('sort')],
            (int) $this->settings->get('listings_per_page', 12),
        );

        $breadcrumbs = [
            ['name' => 'Home', 'url' => '/'],
            ['name' => 'Locations', 'url' => '/locations'],
            ...collect($location->lineage())->map(fn (Location $item): array => ['name' => $item->name, 'url' => $item->publicPath()])->all(),
        ];

        $title = 'Properties in '.$location->name;
        $seo = SeoBuilder::make($title)
            ->description($location->description ?: 'Homes, apartments and commercial property in '.$location->fullName().'.')
            ->image($location->image)
            ->withMeta($location->seo)
            ->breadcrumbs($breadcrumbs)
            ->schema(StructuredData::webPage($title, null, 'CollectionPage'));

        $this->applyListingSeo($seo, $request, $paginator, $location->publicPath(), $title);

        return Inertia::render('public/locations/show', [
            'location' => [
                'name' => $location->name,
                'full_name' => $location->fullName(),
                'type' => $location->type->label(),
                'description' => $location->description,
                'image' => $location->image?->toPayload($location->name),
            ],
            'children' => $children->map(fn (Location $child): array => [
                'id' => $child->id,
                'name' => $child->name,
                'url' => $child->publicPath(),
                'properties_count' => $counts[$child->id] ?? 0,
                'image' => $child->image?->toPayload($child->name),
            ])->all(),
            'properties' => [
                'data' => PropertyCardResource::collection($paginator->items())->resolve(),
                'meta' => ['current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage(), 'total' => $paginator->total()],
                'links' => $paginator->linkCollection()->all(),
            ],
            'searchUrl' => '/properties?location='.$location->slug,
            'seo' => $seo->toArray(),
        ]);
    }
}
