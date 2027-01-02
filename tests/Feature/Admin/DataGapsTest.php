<?php

use App\Models\Config\DataGap;
use App\Models\Config\Location;
use App\Models\Config\ProjectType;
use App\Models\Properties\Project;
use App\Models\User;
use Database\Seeders\ReferenceSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(fn () => $this->actingAs(User::factory()->create()));

test('an item is added, confirmed, reopened and deleted', function () {
    $item = ['topic' => 'Logo', 'assumption' => 'The JPEG is used.', 'needed' => 'An SVG logo.'];
    $this->post(route('admin.data-gaps.store'), $item)->assertSessionHasNoErrors();
    $gap = DataGap::sole();

    $this->get('/admin')->assertInertia(fn (Assert $page) => $page->where('stats.to_confirm', 1));

    $this->put(route('admin.data-gaps.update', $gap->id), [...$item, 'answer' => 'Sent.', 'confirmed' => true])->assertSessionHasNoErrors();
    expect($gap->fresh())->resolved_at->not->toBeNull()->answer->toBe('Sent.');
    $this->get('/admin')->assertInertia(fn (Assert $page) => $page->where('stats.to_confirm', 0));

    $this->put(route('admin.data-gaps.update', $gap->id), $item);
    expect($gap->fresh()->resolved_at)->toBeNull();

    $this->delete(route('admin.data-gaps.destroy', $gap->id));
    expect(DataGap::count())->toBe(0);
});

test('items are filtered by status and project, and never reach visitors', function () {
    $this->seed(ReferenceSeeder::class);
    $this->post(route('admin.projects.store'), [
        'name' => 'Green Villa', 'project_id' => 'DHL-1',
        'project_type_id' => ProjectType::firstOrFail()->id, 'location_id' => Location::firstOrFail()->id,
    ]);
    $project = Project::where('name', 'Green Villa')->sole();
    DataGap::create(['topic' => 'Logo', 'needed' => 'SVG', 'resolved_at' => now()]);
    DataGap::create(['topic' => 'Unit size', 'needed' => 'secret question', 'project_id' => $project->id]);

    foreach (['status=open' => 'Unit size', 'status=confirmed' => 'Logo', 'project=site' => 'Logo', "project={$project->id}" => 'Unit size'] as $query => $topic) {
        $this->get("/admin/data-gaps?{$query}")->assertInertia(fn (Assert $page) => $page->has('rows.data', 1)->where('rows.data.0.topic', $topic));
    }

    $this->get(route('admin.projects.edit', $project->id))->assertInertia(fn (Assert $page) => $page->has('project.gaps', 1));
    $this->get('/green-villa')->assertOk()->assertDontSee('secret question');
});

test('the topic and what is needed are required', function () {
    $this->post(route('admin.data-gaps.store'), [])->assertSessionHasErrors(['topic', 'needed']);
});
