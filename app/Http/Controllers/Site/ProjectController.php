<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Config\Location;
use App\Models\Properties\Project;
use App\Models\Visual\FloorPlan;
use App\Models\Visual\ProjectImage;
use App\Support\Media;
use App\Support\ProjectCards;
use App\Support\Seo;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    /** Upcoming first, then ongoing, then handover. */
    private const ORDER = ['upcoming' => 0, 'ongoing' => 1, 'handover' => 2];

    /** /properties, /upcoming, /ongoing and /handover share this page. */
    public function index(Request $request): Response
    {
        $segment = $request->path();
        $tab = isset(self::ORDER[$segment]) ? $segment : 'all';

        // Newest first within each status; sortBy is stable, so that order survives.
        $projects = Project::query()
            ->with(ProjectCards::WITH)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->sortBy(fn (Project $project): int => self::ORDER[ProjectCards::typeKey($project->projectType->getAttribute('name'))] ?? count(self::ORDER))
            ->values();

        return Inertia::render('public/projects/index', [
            'tab' => $tab,
            'projects' => ProjectCards::make($projects),
            'locations' => Location::query()->has('projects')->orderBy('name')->get()
                ->map(fn (Location $location): array => ['id' => $location->id, 'name' => $location->getAttribute('name')]),
            'seo' => Seo::page($tab === 'all' ? 'properties' : $tab),
        ]);
    }

    public function show(Project $project): Response
    {
        $project->load(['projectType', 'location', 'image', 'details', 'facilities', 'projectImages', 'floorPlans']);

        $type = $project->projectType->getAttribute('name');
        $map = (string) $project->getAttribute('google_map_url');
        $video = $project->details?->getAttribute('youtube_video_id');
        $name = (string) $project->getAttribute('name');
        $details = [];

        foreach (['apartment_size', 'bedroom', 'bathroom', 'balcony', 'kitchen', 'living_dining', 'parking', 'garage_no', 'garage_size', 'apartment_direction'] as $key) {
            $details[$key] = $project->details?->getAttribute($key);
        }

        $planIds = $project->floorPlans->modelKeys();

        return Inertia::render('public/projects/show', [
            'project' => [
                'title' => $name,
                'code' => $project->project_id,
                // Handover projects are complete; every other status is still being built.
                'status' => ProjectCards::typeKey($type) === 'handover' ? 'Ready to Move' : ProjectCards::typeLabel($type),
                'address' => $project->getAttribute('address') ?: $project->location?->getAttribute('name'),
                'description' => $project->getAttribute('description'),
                'surroundings' => $project->getAttribute('surroundings'),
                'price' => $project->getAttribute('price'),
                'size' => $project->getAttribute('size'),
                'floors' => $project->getAttribute('floors'),
                'construction_start_date' => $project->getAttribute('construction_start_date'),
                'handover_date' => $project->getAttribute('handover_date'),
                'details' => $details,
                'facilities' => $project->facilities->map(fn ($facility): string => (string) $facility->getAttribute('name')),
                'cover_image' => Media::image(
                    $project->projectImages->first() ? asset($project->projectImages->first()->image) : $project->image?->getAttribute('path'),
                    $name,
                ),
                'images' => $project->projectImages->values()->map(fn (ProjectImage $image, int $index): ?array => Media::image(
                    asset($image->image),
                    $name.', photo '.($index + 1),
                    $image->getKey(),
                )),
                'plans' => $project->floorPlans->map(fn (FloorPlan $plan): array => [
                    'id' => $plan->id,
                    'title' => $plan->title,
                    'unit_type' => $plan->unit_type,
                    'floor_range' => $plan->floor_range,
                    'size' => $plan->size,
                    'bedroom' => $plan->bedroom,
                    'bathroom' => $plan->bathroom,
                    'image' => $plan->imageUrl(),
                    'width' => $plan->width,
                    'height' => $plan->height,
                    'pdf_url' => $plan->pdfUrl(),
                    'areas' => $plan->areasLinkedTo($planIds),
                ]),
                'video_url' => $video ? "https://www.youtube-nocookie.com/embed/{$video}?rel=0" : null,
                // Only Google's embed addresses can be framed; anything else is a link.
                'map_url' => $map ?: null,
                'map_embeds' => str_contains($map, 'output=embed') || str_contains($map, '/maps/embed'),
            ],
            'seo' => Seo::project($project),
        ]);
    }
}
