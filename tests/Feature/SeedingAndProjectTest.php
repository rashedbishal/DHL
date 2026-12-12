<?php

use App\Models\Config\ProjectType;
use App\Models\Properties\Project;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    $this->seed(DatabaseSeeder::class);
});

test('there are no hotel or resort project types', function () {
    expect(ProjectType::orderBy('id')->pluck('name')->all())
        ->toBe(['Handover Project', 'Ongoing Project', 'Upcoming Project']);
});

test('seeding twice does not duplicate anything', function () {
    $tables = ['project_types', 'locations', 'facilities', 'tags', 'galleries', 'projects', 'carousels', 'testimonials'];
    $count = fn (): array => array_map(fn (string $table): int => DB::table($table)->count(), $tables);
    $before = $count();

    $this->seed(DatabaseSeeder::class);

    expect($count())->toBe($before);
});

test('deleting a project removes its attachments', function () {
    $project = Project::firstOrFail();
    $code = $project->project_id;
    $project->delete();

    foreach (['details' => 'detailable_id', 'facilitable' => 'facilitable_id', 'taggable' => 'taggable_id', 'images' => 'imageable_id', 'project_images' => 'project_id'] as $table => $column) {
        expect(DB::table($table)->where($column, $code)->count())->toBe(0, $table);
    }
});
