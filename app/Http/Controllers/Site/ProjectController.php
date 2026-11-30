<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Site\Concerns\ListingSeo;
use App\Http\Resources\ProjectCardResource;
use App\Http\Resources\PropertyCardResource;
use App\Models\Media;
use App\Models\Project;
use App\Services\PropertySearch;
use App\Services\Seo\SeoBuilder;
use App\Services\Seo\StructuredData;
use App\Support\Format;
use App\Support\Markdown;
use App\Support\VideoEmbed;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    use ListingSeo;

    public function index(Request $request): Response
    {
        $paginator = Project::query()->published()->with(['coverImage', 'location'])
            ->orderByDesc('is_featured')->orderBy('sort_order')->latest('id')
            ->paginate(12);

        $breadcrumbs = [['name' => 'Home', 'url' => '/'], ['name' => 'Projects', 'url' => '/projects']];
        $seo = SeoBuilder::make('Projects & developments')
            ->description('Current and completed developments.')
            ->breadcrumbs($breadcrumbs)
            ->schema(StructuredData::webPage('Projects & developments', null, 'CollectionPage'));

        $this->applyListingSeo($seo, $request, $paginator, '/projects', 'Projects & developments');

        return Inertia::render('public/projects/index', [
            'projects' => [
                'data' => ProjectCardResource::collection($paginator->items())->resolve(),
                'meta' => ['current_page' => $paginator->currentPage(), 'last_page' => $paginator->lastPage(), 'total' => $paginator->total()],
                'links' => $paginator->linkCollection()->all(),
            ],
            'seo' => $seo->toArray(),
        ]);
    }

    public function show(Project $project): Response
    {
        abort_unless($project->is_published, 404);

        $project->load(['coverImage', 'images', 'brochure', 'location', 'seo.ogImage']);
        $properties = $project->properties()->published()->with(PropertySearch::CARD_RELATIONS)->latest('published_at')->limit(12)->get();
        $embed = VideoEmbed::parse($project->video_url);

        $breadcrumbs = [
            ['name' => 'Home', 'url' => '/'],
            ['name' => 'Projects', 'url' => '/projects'],
            ['name' => $project->title, 'url' => $project->publicPath()],
        ];

        $seo = SeoBuilder::make($project->title)
            ->description($project->short_description ?: Markdown::excerpt($project->description))
            ->canonical(url()->to($project->publicPath()))
            ->image($project->coverImage, $project->title)
            ->withMeta($project->seo)
            ->breadcrumbs($breadcrumbs)
            ->schema(StructuredData::project($project));

        return Inertia::render('public/projects/show', [
            'project' => [
                ...(new ProjectCardResource($project))->resolve(),
                'description_html' => Markdown::toHtml($project->description),
                'developer' => $project->developer,
                'address' => $project->address,
                'location_url' => $project->location?->publicPath(),
                'total_units' => $project->total_units,
                'starting_price_formatted' => Format::price($project->starting_price, $project->currency),
                'images' => $project->images->map(fn (Media $media): array => $media->toPayload($project->title))->all(),
                'brochure_url' => $project->brochure?->url(),
                'video' => $embed ? ['type' => $embed['provider'], 'url' => $embed['embed_url']] : null,
                'latitude' => $project->latitude !== null ? (float) $project->latitude : null,
                'longitude' => $project->longitude !== null ? (float) $project->longitude : null,
            ],
            'properties' => PropertyCardResource::collection($properties)->resolve(),
            'seo' => $seo->toArray(),
        ]);
    }
}
