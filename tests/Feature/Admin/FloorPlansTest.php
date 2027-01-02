<?php

use App\Models\Config\Location;
use App\Models\Config\ProjectType;
use App\Models\Properties\Project;
use App\Models\User;
use App\Models\Visual\FloorPlan;
use Database\Seeders\ReferenceSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Storage::fake('public');
    $this->seed(ReferenceSeeder::class);
    $this->actingAs(User::factory()->create());
});

function planProject(string $name = 'Green Villa'): Project
{
    test()->post(route('admin.projects.store'), [
        'name' => $name,
        'project_id' => $name,
        'project_type_id' => ProjectType::firstOrFail()->id,
        'location_id' => Location::firstOrFail()->id,
    ])->assertSessionHasNoErrors();

    return Project::where('name', $name)->sole();
}

/** @param  array<string, mixed>  $overrides */
function createPlan(Project $project, array $overrides = []): FloorPlan
{
    test()->post(route('admin.projects.plans.store', $project->id), [
        'title' => 'Type A',
        'image' => UploadedFile::fake()->image('plan.webp', 80, 60),
        ...$overrides,
    ])->assertSessionHasNoErrors();

    return FloorPlan::orderByDesc('id')->firstOrFail();
}

/** @param  array<string, mixed>  $overrides */
function planArea(array $overrides = []): array
{
    return ['label' => 'Bed', 'size' => "11'-6\" x 11'-0\"", 'plan_id' => null, 'points' => [[0, 0], [0.5, 0], [0.5, 0.25]], ...$overrides];
}

function planFile(string $name): string
{
    return FloorPlan::FOLDER.'/'.$name;
}

test('a plan is stored with its image, pdf and areas and shown to visitors', function () {
    $project = planProject();
    $unit = createPlan($project, ['size' => '898 sft', 'pdf' => UploadedFile::fake()->create('plan.pdf', 20, 'application/pdf')]);
    $floor = createPlan($project, ['title' => 'Typical floor', 'areas' => json_encode([planArea(['label' => 'Unit A', 'plan_id' => $unit->id])])]);

    Storage::disk('public')->assertExists([planFile($unit->image), planFile($unit->pdf), planFile($floor->image)]);
    expect([$unit->width, $unit->height])->toBe([80, 60]);

    auth()->logout();
    $this->get('/green-villa')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->has('project.plans', 2)
        ->where('project.plans.0.size', '898 sft')
        ->where('project.plans.1.areas.0.plan_id', $unit->id)
        ->where('project.plans.1.areas.0.points.1', [0.5, 0]));
});

test('an image is required for a new plan only', function () {
    $project = planProject();
    $this->post(route('admin.projects.plans.store', $project->id), ['title' => 'Type A'])->assertSessionHasErrors('image');

    $plan = createPlan($project);
    $this->put(route('admin.projects.plans.update', [$project->id, $plan->id]), ['title' => 'Type B'])->assertSessionHasNoErrors();
    expect($plan->fresh())->title->toBe('Type B')->image->toBe($plan->image);
});

test('replaced and removed files are deleted', function () {
    $project = planProject();
    $plan = createPlan($project, ['pdf' => UploadedFile::fake()->create('plan.pdf', 20, 'application/pdf')]);

    $this->put(route('admin.projects.plans.update', [$project->id, $plan->id]), [
        'title' => 'Type A', 'image' => UploadedFile::fake()->image('new.webp', 30, 90), 'remove_pdf' => true,
    ])->assertSessionHasNoErrors();

    Storage::disk('public')->assertMissing([planFile($plan->image), planFile($plan->pdf)]);
    expect($plan->fresh())->height->toBe(90)->pdf->toBeNull();
});

test('bad areas are rejected', function (mixed $areas, string $error) {
    $project = planProject();
    $plan = createPlan($project);
    $areas = value($areas);

    $this->put(route('admin.projects.plans.update', [$project->id, $plan->id]), [
        'title' => 'Type A', 'areas' => is_string($areas) ? $areas : json_encode($areas),
    ])->assertSessionHasErrors($error);
})->with([
    'not json' => ['{oops', 'areas'],
    'no name' => [fn () => [planArea(['label' => ''])], 'areas.0.label'],
    'two corners' => [fn () => [planArea(['points' => [[0, 0], [1, 1]]])], 'areas.0.points'],
    'outside the image' => [fn () => [planArea(['points' => [[0, 0], [1, 1], [1.2, 0]]])], 'areas.0.points.2.0'],
]);

test('an area can only open another plan of the same project', function () {
    $project = planProject();
    $plan = createPlan($project);
    $foreign = createPlan(planProject('Other Villa'));

    foreach ([$plan->id, $foreign->id] as $target) {
        $this->put(route('admin.projects.plans.update', [$project->id, $plan->id]), [
            'title' => 'Type A', 'areas' => json_encode([planArea(['plan_id' => $target])]),
        ])->assertSessionHasErrors('areas.0.plan_id');
    }

    $this->get(route('admin.projects.plans.edit', [$project->id, $foreign->id]))->assertNotFound();
});

test('a link to a deleted plan is dropped', function () {
    $project = planProject();
    $unit = createPlan($project);
    $floor = createPlan($project, ['areas' => json_encode([planArea(['plan_id' => $unit->id])])]);

    $this->delete(route('admin.projects.plans.destroy', [$project->id, $unit->id]))->assertRedirect(route('admin.projects.edit', $project->id));
    Storage::disk('public')->assertMissing(planFile($unit->image));

    $this->get('/green-villa')->assertInertia(fn (Assert $page) => $page->where('project.plans.0.areas.0.plan_id', null));
    $this->get(route('admin.projects.plans.edit', [$project->id, $floor->id]))
        ->assertInertia(fn (Assert $page) => $page->where('areas.0.plan_id', null));
});

test('deleting a project deletes its plans and their files', function () {
    $project = planProject();
    $plan = createPlan($project);

    $this->delete(route('admin.projects.destroy', $project->id));
    expect(FloorPlan::count())->toBe(0);
    Storage::disk('public')->assertMissing(planFile($plan->image));
});

test('guests cannot manage plans', function () {
    $project = planProject();
    auth()->logout();
    $this->post(route('admin.projects.plans.store', $project->id))->assertRedirect(route('login'));
});
