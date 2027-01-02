<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Controller;
use App\Models\Config\DataGap;
use App\Models\Config\Details;
use App\Models\Config\Facility;
use App\Models\Config\Location;
use App\Models\Config\ProjectType;
use App\Models\Config\Tag;
use App\Models\Properties\Project;
use App\Models\Visual\FloorPlan;
use App\Models\Visual\Image;
use App\Models\Visual\ProjectImage;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\ProjectLinks;
use App\Support\ReservedSlugs;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    use ListsRecords;

    /** Upload limits in kilobytes. */
    private const THUMBNAIL_MAX_KB = 300;

    private const GALLERY_MAX_KB = 2048;

    private const DETAIL_FIELDS = [
        'apartment_size', 'bedroom', 'bathroom', 'balcony', 'kitchen', 'living_dining',
        'parking', 'garage_no', 'garage_size', 'apartment_direction', 'youtube_video_id',
    ];

    private const DIRECTIONS = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];

    private const META = [
        'title' => 'Projects',
        'singular' => 'Project',
        'description' => 'Handover, ongoing and upcoming developments.',
        'route' => 'admin.projects',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);
        $type = is_numeric($request->query('type')) ? (int) $request->query('type') : null;

        $projects = Project::query()
            ->with(['projectType:id,name', 'location:id,name', 'image'])
            ->withCount('projectImages')
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('project_id', 'like', "%{$search}%")
                ->orWhere('address', 'like', "%{$search}%")))
            ->when($type, fn ($query) => $query->where('project_type_id', $type))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $projects, self::META, [
            ['key' => 'thumbnail', 'label' => '', 'type' => 'image'],
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'code', 'label' => 'Project ID', 'type' => 'muted'],
            ['key' => 'type', 'label' => 'Type', 'type' => 'badge'],
            ['key' => 'location', 'label' => 'Location', 'type' => 'muted'],
            ['key' => 'featured', 'label' => 'Featured', 'type' => 'boolean'],
            ['key' => 'images', 'label' => 'Photos', 'type' => 'number'],
        ], fn (Project $project): array => [
            'thumbnail' => $project->image ? ['url' => $project->image->getAttribute('path')] : null,
            'view_url' => '/'.$project->getAttribute('slug'),
            'name' => $project->getAttribute('name'),
            'code' => $project->project_id,
            'type' => $project->projectType->getAttribute('name'),
            'location' => $project->location?->getAttribute('name'),
            'featured' => (bool) $project->getAttribute('isFeatured'),
            'images' => $project->getAttribute('project_images_count'),
        ], [[
            'name' => 'type',
            'label' => 'Types',
            'options' => $this->options(ProjectType::query()->orderBy('id')->get()),
        ]]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(Project::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $this->validateProject($request, null);

        try {
            $project = DB::transaction(function () use ($request): Project {
                $project = new Project;
                $this->fillProject($project, $request);
                $project->save();

                $details = new Details;
                $details->forceFill($this->detailAttributes($request));
                $project->details()->save($details);

                $project->facilities()->sync($request->input('facilities', []));
                $project->tags()->sync($request->input('tags', []));

                $this->storeThumbnail($project, $request);
                $this->storeGallery($project, $request);

                return $project;
            });
        } catch (\Throwable $e) {
            report($e);
            $this->toast('The project could not be saved. Please try again.', 'error');

            return back();
        }

        $this->toast('Project created.');

        return to_route('admin.projects.edit', $project->id);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $project = Project::query()->findOrFail($id);
        $this->validateProject($request, $project);

        // Gallery files live in a per-status folder, so a status change has to move
        // them; that happens only after the database changes have committed.
        $galleryMove = null;

        try {
            DB::transaction(function () use ($request, $project, &$galleryMove): void {
                $oldCode = $project->project_id;
                // Looked up directly so the projectType relation is not cached with the old type.
                $oldFolder = ProjectType::query()->whereKey($project->getAttribute('project_type_id'))->first()?->storageFolder();
                $this->fillProject($project, $request);
                $project->save();

                // project_images follows the new code through its ON UPDATE CASCADE key;
                // the polymorphic attachments are re-pointed here.
                if ($project->project_id !== $oldCode) {
                    $this->repointAttachments($project, $oldCode);
                }

                $newFolder = $project->projectType->storageFolder();
                if ($oldFolder && $oldFolder !== $newFolder) {
                    // Captured before this request's new uploads, which go straight to the new folder.
                    $galleryMove = [
                        'from' => $oldFolder,
                        'to' => $newFolder,
                        'files' => DB::table('project_images')->where('project_id', $project->project_id)->pluck('image')->all(),
                    ];
                }

                $details = $project->details ?? new Details;
                $details->forceFill($this->detailAttributes($request));
                $project->details()->save($details);

                // An empty selection is not sent by the form at all, so a missing key means "none".
                $project->facilities()->sync($request->input('facilities', []));
                $project->tags()->sync($request->input('tags', []));

                $this->storeThumbnail($project, $request);
                $this->storeGallery($project, $request);
            });
        } catch (\Throwable $e) {
            report($e);
            $this->toast('The project could not be saved. Please try again.', 'error');

            return back();
        }

        $failed = $galleryMove ? $this->moveGalleryFiles($galleryMove['from'], $galleryMove['to'], $galleryMove['files']) : 0;

        $failed > 0
            ? $this->toast("Project saved, but {$failed} gallery image(s) could not be moved to the new status folder. Please re-upload them.", 'error')
            : $this->toast('Project saved.');

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        $project = Project::query()->findOrFail($id);

        DB::transaction(function () use ($project): void {
            $disk = Storage::disk('public');

            if ($project->image) {
                $disk->delete('properties/propertyThumbs/'.$project->image->getRawOriginal('path'));
            }

            $folder = $project->projectType->storageFolder();

            foreach ($project->projectImages as $image) {
                $disk->delete($folder.'/'.$image->getRawOriginal('image'));
            }

            $project->floorPlans->each(fn (FloorPlan $plan) => $plan->deleteFiles());

            $project->delete();
        });

        $this->toast('Project deleted.');

        return $this->afterDelete('admin.projects');
    }

    public function destroyImage(int $id, int $image): RedirectResponse
    {
        $project = Project::query()->findOrFail($id);
        $projectImage = ProjectImage::query()->where('project_id', $project->project_id)->findOrFail($image);

        Storage::disk('public')->delete($project->projectType->storageFolder().'/'.$projectImage->getRawOriginal('image'));
        $projectImage->delete();

        $this->toast('Image deleted.');

        return back();
    }

    private function validateProject(Request $request, ?Project $project): void
    {
        $this->normalizeInput($request);

        $request->validate([
            'name' => ['required', 'string', FieldLimits::max('property.name'), Rule::unique('projects', 'name')->ignore($project?->id), $this->uniqueWebAddress($project)],
            'project_id' => ['required', 'string', FieldLimits::max('property.project_id'), Rule::unique('projects', 'project_id')->ignore($project?->id)],
            'project_type_id' => ['required', 'integer', Rule::exists('project_types', 'id')],
            'location_id' => ['required', 'integer', Rule::exists('locations', 'id')],
            'price' => ['nullable', 'integer', 'min:0', 'max:2147483647'],
            'floors' => ['nullable', 'regex:/^G\+[0-9]{1,2}$/'],
            // Free text (e.g. "5 Katha", "1,175-1,250 sq ft", "2-3", "Studio"); the admin types the unit.
            'size' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'address' => ['nullable', 'string', FieldLimits::max('property.address')],
            'apartment_size' => ['nullable', 'string', FieldLimits::max('property.apartment_size')],
            'garage_size' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'bedroom' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'bathroom' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'balcony' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'kitchen' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'living_dining' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'parking' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'garage_no' => ['nullable', 'string', FieldLimits::max('property.detail')],
            'apartment_direction' => ['nullable', Rule::in(self::DIRECTIONS)],
            // Free text: a year, a month or a full date ("2027", "Mar 2027", "06 Mar 2027").
            'construction_start_date' => ['nullable', 'string', FieldLimits::max('property.date')],
            'handover_date' => ['nullable', 'string', FieldLimits::max('property.date')],
            'isFeatured' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string', FieldLimits::max('property.description')],
            'surroundings' => ['nullable', 'string', FieldLimits::max('property.surroundings')],
            'google_map_url' => ['nullable', 'url', FieldLimits::max('property.google_map_url')],
            'youtube_video_id' => ['nullable', 'regex:/^[A-Za-z0-9_-]{11}$/'],
            'facilities' => ['array'],
            'facilities.*' => ['integer', Rule::exists('facilities', 'id')],
            'tags' => ['array'],
            'tags.*' => ['integer', Rule::exists('tags', 'id')],
            'thumbnail' => ['nullable', 'file', 'mimes:webp', 'max:'.self::THUMBNAIL_MAX_KB],
            'project_images' => ['array'],
            'project_images.*' => ['file', 'mimes:webp', 'max:'.self::GALLERY_MAX_KB],
        ], [
            'project_id.unique' => 'Another project already uses this Project ID.',
            'floors.regex' => 'Please enter a valid number of floors (0-99).',
            'google_map_url.url' => 'Please enter a valid URL (e.g. https://maps.google.com/...).',
            'youtube_video_id.regex' => 'Please enter a valid YouTube video ID (11 characters, e.g. dQw4w9WgXcQ) — not a full URL.',
        ], [
            'project_id' => 'Project ID',
            'project_type_id' => 'project type',
            'location_id' => 'location',
            'project_images.*' => 'gallery image',
        ]);
    }

    /** Two different names can still produce the same page address. */
    private function uniqueWebAddress(?Project $project): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($project): void {
            $slug = Str::slug((string) $value);

            if (ReservedSlugs::has($slug)) {
                $fail('The site already has a page at /'.$slug.', so a project with this name could not be opened.');

                return;
            }

            $taken = Project::query()->where('slug', $slug)->whereKeyNot($project->id ?? 0)->exists();

            if ($slug === '' || $taken) {
                $fail($slug === '' ? 'The name needs at least one letter or number.' : 'Another project has a name that gives the same web address.');
            }
        };
    }

    /** Rewrites pasted links into embeddable ones and casts bare numbers to text. */
    private function normalizeInput(Request $request): void
    {
        $request->merge([
            'google_map_url' => ProjectLinks::googleMapEmbed($request->input('google_map_url')),
            'youtube_video_id' => ProjectLinks::youtubeId($request->input('youtube_video_id')),
        ]);

        foreach (['size', 'apartment_size', 'garage_size', 'bedroom', 'bathroom', 'floors', 'construction_start_date', 'handover_date'] as $key) {
            $value = $request->input($key);

            if (is_int($value) || is_float($value)) {
                $request->merge([$key => (string) $value]);
            }
        }
    }

    private function fillProject(Project $project, Request $request): void
    {
        foreach (['name', 'address', 'google_map_url', 'price', 'size', 'floors', 'construction_start_date', 'handover_date', 'description', 'surroundings', 'project_type_id', 'location_id', 'project_id'] as $key) {
            $project->setAttribute($key, $request->input($key));
        }

        $project->setAttribute('isFeatured', $request->boolean('isFeatured'));
    }

    /**
     * @return array<string, mixed>
     */
    private function detailAttributes(Request $request): array
    {
        $attributes = [];

        foreach (self::DETAIL_FIELDS as $key) {
            $attributes[$key] = $request->input($key);
        }

        return $attributes;
    }

    private function storeThumbnail(Project $project, Request $request): void
    {
        $file = $request->file('thumbnail');

        if (! $file instanceof UploadedFile) {
            return;
        }

        $previous = $project->image?->getRawOriginal('path');
        $name = $project->getAttribute('slug').'-thumbnail-'.time().'-'.Str::random(8).'.'.ImageOptimizer::extension($file);

        if (! ImageOptimizer::optimizeAndStore($file, 'properties/propertyThumbs', $name, 'public', 1000, 80)) {
            throw new \RuntimeException("Failed to store thumbnail image: {$name}");
        }

        if ($previous) {
            Storage::disk('public')->delete("properties/propertyThumbs/{$previous}");
        }

        $image = $project->image ?? new Image;
        $image->setAttribute('path', $name);
        $image->project()->associate($project);
        $image->save();
    }

    private function storeGallery(Project $project, Request $request): void
    {
        foreach ((array) $request->file('project_images') as $file) {
            $name = $project->getAttribute('slug').'-'.time().'-'.uniqid().'.'.ImageOptimizer::extension($file);

            if (! ImageOptimizer::optimizeAndStore($file, $project->projectType->storageFolder(), $name, 'public', 1920, 80)) {
                throw new \RuntimeException("Failed to store project image: {$name}");
            }

            $image = new ProjectImage;
            $image->setAttribute('image', $name);
            $image->project()->associate($project);
            $image->save();
        }
    }

    /**
     * Thumbnail, video, details, facilities and tags are attached to a project by
     * its code (projects.project_id) with no foreign key, so a code change has to
     * carry them over explicitly.
     */
    private function repointAttachments(Project $project, string $oldCode): void
    {
        $type = $project->getMorphClass();
        $morphs = [
            'images' => 'imageable',
            'videos' => 'videoable',
            'details' => 'detailable',
            'facilitable' => 'facilitable',
            'taggable' => 'taggable',
        ];

        foreach ($morphs as $table => $morph) {
            // The new code is unique among projects, so any rows already carrying it are
            // leftovers with no owner; clear them so they can't attach to this project.
            DB::table($table)->where("{$morph}_type", $type)->where("{$morph}_id", $project->project_id)->delete();
            DB::table($table)->where("{$morph}_type", $type)->where("{$morph}_id", $oldCode)->update(["{$morph}_id" => $project->project_id]);
        }

        $project->unsetRelation('details')->unsetRelation('image')->unsetRelation('facilities')->unsetRelation('tags');
    }

    /**
     * Moves gallery files between status folders on the public disk. Files already
     * in place, or missing from the old folder, are left alone.
     *
     * @param  array<int, string>  $files
     * @return int number of files that could not be moved
     */
    private function moveGalleryFiles(string $from, string $to, array $files): int
    {
        $disk = Storage::disk('public');
        $failed = 0;

        foreach ($files as $file) {
            $source = "{$from}/{$file}";
            $target = "{$to}/{$file}";

            if ($disk->exists($target) || ! $disk->exists($source)) {
                continue;
            }

            try {
                if (! $disk->move($source, $target)) {
                    throw new \RuntimeException('move returned false');
                }
            } catch (\Throwable $e) {
                $failed++;
                Log::error("Failed to move project gallery image {$source} to {$target}: {$e->getMessage()}");
            }
        }

        return $failed;
    }

    /**
     * @param  iterable<Model>  $models
     * @return array<int, array{value: mixed, label: mixed}>
     */
    private function options(iterable $models): array
    {
        return collect($models)->map(fn ($model): array => [
            'value' => $model->getKey(),
            'label' => $model->getAttribute('name'),
        ])->values()->all();
    }

    private function form(?Project $project): Response
    {
        $project?->load(['details', 'facilities', 'tags', 'projectImages', 'image', 'floorPlans', 'dataGaps']);

        $values = [];

        foreach (['name', 'project_id', 'project_type_id', 'location_id', 'address', 'google_map_url', 'price', 'size', 'floors', 'construction_start_date', 'handover_date', 'description', 'surroundings'] as $key) {
            $values[$key] = (string) $project?->getAttribute($key);
        }

        foreach (self::DETAIL_FIELDS as $key) {
            $values[$key] = (string) $project?->details?->getAttribute($key);
        }

        $values['isFeatured'] = (bool) $project?->getAttribute('isFeatured');
        $values['facilities'] = $project?->facilities->modelKeys() ?? [];
        $values['tags'] = $project?->tags->modelKeys() ?? [];

        return Inertia::render('admin/projects/form', [
            'project' => $project ? [
                'id' => $project->id,
                'name' => $project->getAttribute('name'),
                'url' => '/'.$project->getAttribute('slug'),
                'thumbnail_url' => $project->image?->getAttribute('path'),
                'images' => $project->projectImages->map(fn (ProjectImage $image): array => [
                    'id' => $image->getKey(),
                    'url' => asset($image->image),
                ])->all(),
                'plans' => $project->floorPlans->map(fn (FloorPlan $plan): array => [
                    'id' => $plan->id,
                    'title' => $plan->title,
                    'url' => $plan->imageUrl(),
                    'areas' => count($plan->areas ?? []),
                ])->all(),
                'gaps' => $project->dataGaps->whereNull('resolved_at')->map(fn (DataGap $gap): array => [
                    'id' => $gap->id,
                    'topic' => $gap->topic,
                    'needed' => $gap->needed,
                ])->values()->all(),
            ] : null,
            'values' => $values,
            'types' => $this->options(ProjectType::query()->orderBy('id')->get()),
            'locations' => $this->options(Location::query()->orderBy('name')->get()),
            'facilities' => $this->options(Facility::query()->orderBy('name')->get()),
            'tags' => $this->options(Tag::query()->orderBy('name')->get()),
            'directions' => self::DIRECTIONS,
            'limits' => FieldLimits::LIMITS,
            'uploadLimits' => ['thumbnail' => self::THUMBNAIL_MAX_KB, 'gallery' => self::GALLERY_MAX_KB],
        ]);
    }
}
