<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Properties\Project;
use App\Models\Visual\FloorPlan;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Floor plans of one project, with the clickable areas drawn on them. */
class FloorPlanController extends Controller
{
    use SavesContent;

    /** Upload limits in kilobytes. */
    private const PLAN_STORED_KB = 2048;

    private const PDF_MAX_KB = 10240;

    /** Longest side of the stored image; room sizes must stay readable when zoomed in. */
    private const MAX_DIMENSION = 2400;

    private const TEXT = ['title', 'unit_type', 'floor_range', 'size', 'bedroom', 'bathroom'];

    public function create(int $project): Response
    {
        return $this->form(Project::query()->findOrFail($project), null);
    }

    public function edit(int $project, int $plan): Response
    {
        $owner = Project::query()->findOrFail($project);

        return $this->form($owner, $owner->floorPlans()->findOrFail($plan));
    }

    public function store(Request $request, int $project): RedirectResponse
    {
        $owner = Project::query()->findOrFail($project);
        $plan = new FloorPlan;
        $plan->project()->associate($owner);
        $values = $this->validated($request, $owner, $plan);

        return $this->attempt(fn () => $this->persist($request, $values, $plan), 'Floor plan added.')
            ? to_route('admin.projects.plans.edit', [$owner->id, $plan->id])
            : back();
    }

    public function update(Request $request, int $project, int $plan): RedirectResponse
    {
        $owner = Project::query()->findOrFail($project);
        $record = $owner->floorPlans()->findOrFail($plan);
        $values = $this->validated($request, $owner, $record);
        $this->attempt(fn () => $this->persist($request, $values, $record), 'Floor plan saved.');

        return back();
    }

    public function destroy(int $project, int $plan): RedirectResponse
    {
        $record = Project::query()->findOrFail($project)->floorPlans()->findOrFail($plan);
        $record->delete();
        $record->deleteFiles();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Floor plan deleted.']);

        return to_route('admin.projects.edit', $project);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, Project $project, FloorPlan $plan): array
    {
        // Sent as one JSON string: as form fields, a detailed plan could exceed PHP's max_input_vars.
        if (is_string($request->input('areas'))) {
            $request->merge(['areas' => json_decode($request->input('areas'), true) ?? 'invalid']);
        }

        return $request->validate([
            'title' => ['required', 'string', FieldLimits::max('plan.title')],
            'unit_type' => ['nullable', 'string', FieldLimits::max('plan.unit_type')],
            'floor_range' => ['nullable', 'string', FieldLimits::max('plan.floor_range')],
            'size' => ['nullable', 'string', FieldLimits::max('plan.size')],
            'bedroom' => ['nullable', 'string', FieldLimits::max('plan.rooms')],
            'bathroom' => ['nullable', 'string', FieldLimits::max('plan.rooms')],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'image' => ImageOptimizer::rules(! $plan->exists),
            'pdf' => ['nullable', 'file', 'mimes:pdf', 'max:'.self::PDF_MAX_KB],
            'remove_pdf' => ['nullable', 'boolean'],
            'areas' => ['nullable', 'array', 'max:60'],
            'areas.*.label' => ['required', 'string', FieldLimits::max('plan.area_label')],
            'areas.*.size' => ['nullable', 'string', FieldLimits::max('plan.size')],
            'areas.*.plan_id' => ['nullable', 'integer', Rule::exists('floor_plans', 'id')->where('project_id', $project->id)->whereNot('id', $plan->id ?? 0)],
            'areas.*.points' => ['required', 'array', 'min:3', 'max:40'],
            'areas.*.points.*' => ['array', 'size:2'],
            'areas.*.points.*.*' => ['required', 'numeric', 'between:0,1'],
        ], [
            'areas.*.label.required' => 'Every area needs a name.',
        ], [
            'image' => 'plan image',
            'areas.*.label' => 'area name',
            'areas.*.size' => 'area size',
            'areas.*.plan_id' => 'linked plan',
        ]);
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function persist(Request $request, array $values, FloorPlan $plan): void
    {
        foreach (self::TEXT as $key) {
            $plan->setAttribute($key, $values[$key] ?? null);
        }

        $plan->sort_order = (int) ($values['sort_order'] ?? 0);
        $plan->areas = array_map(fn (array $area): array => [
            'label' => $area['label'],
            'size' => $area['size'] ?? null,
            'plan_id' => isset($area['plan_id']) ? (int) $area['plan_id'] : null,
            'points' => array_map(fn (array $point): array => [round((float) $point[0], 5), round((float) $point[1], 5)], array_values($area['points'])),
        ], array_values($values['areas'] ?? []));

        $disk = Storage::disk('public');
        $replaced = [];
        $prefix = $plan->project->getAttribute('slug').'-plan';

        if ($file = $request->file('image')) {
            $replaced[] = $plan->image;
            $plan->image = $this->storeImage($file, FloorPlan::FOLDER, $prefix, self::MAX_DIMENSION, self::PLAN_STORED_KB);
            [$plan->width, $plan->height] = getimagesizefromstring((string) $disk->get(FloorPlan::FOLDER.'/'.$plan->image)) ?: throw new \RuntimeException('The stored plan image could not be read.');
        }

        if ($file = $request->file('pdf')) {
            $replaced[] = $plan->pdf;
            $plan->pdf = $prefix.'-'.time().'-'.Str::random(8).'.pdf';

            if ($file->storeAs(FloorPlan::FOLDER, $plan->pdf, 'public') === false) {
                throw new \RuntimeException('Failed to store the plan PDF.');
            }
        } elseif ($request->boolean('remove_pdf')) {
            $replaced[] = $plan->pdf;
            $plan->pdf = null;
        }

        $plan->save();

        foreach (array_filter($replaced) as $old) {
            $this->deleteFile(FloorPlan::FOLDER, $old);
        }
    }

    private function form(Project $project, ?FloorPlan $plan): Response
    {
        $values = ['sort_order' => (string) ($plan ? $plan->sort_order : (int) $project->floorPlans()->max('sort_order') + 1)];

        foreach (self::TEXT as $key) {
            $values[$key] = (string) $plan?->getAttribute($key);
        }

        return Inertia::render('admin/projects/plan', [
            'project' => ['id' => $project->id, 'name' => $project->getAttribute('name'), 'url' => '/'.$project->getAttribute('slug')],
            'plan' => $plan ? [
                'id' => $plan->id,
                'title' => $plan->title,
                'image_url' => $plan->imageUrl(),
                'width' => $plan->width,
                'height' => $plan->height,
                'pdf_url' => $plan->pdfUrl(),
            ] : null,
            'values' => $values,
            'areas' => $plan?->areasLinkedTo($project->floorPlans()->pluck('id')->all()) ?? [],
            'otherPlans' => $project->floorPlans()->whereKeyNot($plan->id ?? 0)->get()
                ->map(fn (FloorPlan $other): array => ['value' => $other->id, 'label' => $other->title])->all(),
            'limits' => FieldLimits::LIMITS,
            'uploadLimits' => ['image' => ImageOptimizer::UPLOAD_KB, 'pdf' => self::PDF_MAX_KB],
        ]);
    }
}
