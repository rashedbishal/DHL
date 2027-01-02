<?php

use App\Models\Config\Facility;
use App\Models\Config\Location;
use App\Models\Config\ProjectType;
use App\Models\Config\Tag;
use App\Models\Properties\Project;
use App\Models\User;
use Database\Seeders\ReferenceSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Storage::fake('public');
    $this->seed(ReferenceSeeder::class);
    $this->actingAs(User::factory()->create());
});

function typeId(string $name = 'Ongoing'): int
{
    return ProjectType::where('name', "{$name} Project")->sole()->id;
}

/** @param  array<string, mixed>  $overrides */
function projectData(array $overrides = []): array
{
    return [
        'name' => 'Hamid Villa',
        'project_id' => '#103',
        'project_type_id' => typeId(),
        'location_id' => Location::where('name', 'Dhaka')->sole()->id,
        ...$overrides,
    ];
}

/** @param  array<string, mixed>  $overrides */
function createProject(array $overrides = []): Project
{
    test()->post(route('admin.projects.store'), projectData($overrides))->assertSessionHasNoErrors();

    return Project::orderByDesc('id')->firstOrFail();
}

function updateProject(Project $project, array $overrides = [])
{
    return test()->put(route('admin.projects.update', $project->id), projectData([
        'name' => $project->name,
        'project_id' => $project->project_id,
        'project_type_id' => $project->project_type_id,
        ...$overrides,
    ]));
}

function attachments(string $code): array
{
    $count = fn (string $table, string $column): int => DB::table($table)->where($column, $code)->count();

    return [
        'project_images' => $count('project_images', 'project_id'),
        'images' => $count('images', 'imageable_id'),
        'details' => $count('details', 'detailable_id'),
        'facilitable' => $count('facilitable', 'facilitable_id'),
        'taggable' => $count('taggable', 'taggable_id'),
    ];
}

function fullProject(): Project
{
    return createProject([
        'bedroom' => '3',
        'facilities' => [Facility::firstOrFail()->id],
        'tags' => [Tag::firstOrFail()->id],
        'thumbnail' => UploadedFile::fake()->image('thumb.webp', 30, 40),
        'project_images' => [UploadedFile::fake()->image('a.webp', 30, 40), UploadedFile::fake()->image('b.webp', 30, 40)],
    ]);
}

test('a project is created with its details and files', function () {
    $project = fullProject();

    expect(attachments('#103'))->toBe(['project_images' => 2, 'images' => 1, 'details' => 1, 'facilitable' => 1, 'taggable' => 1])
        ->and($project->slug)->toBe('hamid-villa');
    Storage::disk('public')->assertExists('properties/propertyThumbs/'.$project->image->getRawOriginal('path'));

    foreach ($project->projectImages as $image) {
        Storage::disk('public')->assertExists('properties/ongoingProject/'.$image->getRawOriginal('image'));
    }
});

test('free text details and bare numbers are accepted', function () {
    $project = createProject(['size' => 12000, 'apartment_size' => '1,175 - 1,250 sq ft', 'bedroom' => '2-3', 'bathroom' => 0, 'handover_date' => 'Mar 2027']);

    expect($project->size)->toBe('12000')
        ->and($project->handover_date)->toBe('Mar 2027')
        ->and($project->details->apartment_size)->toBe('1,175 - 1,250 sq ft')
        ->and($project->details->bathroom)->toBe('0');
});

test('pasted map and video links are made embeddable', function () {
    $project = createProject([
        'google_map_url' => 'https://www.google.com/maps/place/x/@23.8041,90.3667,17z',
        'youtube_video_id' => 'https://youtu.be/dQw4w9WgXcQ',
    ]);

    expect($project->google_map_url)->toBe('https://www.google.com/maps?q=23.8041,90.3667&output=embed')
        ->and($project->details->youtube_video_id)->toBe('dQw4w9WgXcQ');
});

test('missing fields give field errors instead of a database error', function () {
    $this->post(route('admin.projects.store'), [])
        ->assertSessionHasErrors(['name', 'project_id', 'project_type_id', 'location_id']);
});

test('duplicate names, web addresses and project ids are rejected', function () {
    createProject();

    $this->post(route('admin.projects.store'), projectData(['project_id' => '#103']))
        ->assertSessionHasErrors(['name', 'project_id' => 'Another project already uses this Project ID.']);
    $this->post(route('admin.projects.store'), projectData(['name' => 'Hamid, Villa!', 'project_id' => '#104']))
        ->assertSessionHasErrors('name');

    expect(Project::count())->toBe(1);
});

test('upload limits are enforced on the server', function () {
    $this->post(route('admin.projects.store'), projectData([
        'thumbnail' => UploadedFile::fake()->create('t.webp', 1025, 'image/webp'),
        'project_images' => [UploadedFile::fake()->create('g.webp', 1025, 'image/webp')],
    ]))->assertSessionHasErrors(['thumbnail', 'project_images.0']);
});

test('building photos that are not 3:4 upright are refused', function () {
    $this->post(route('admin.projects.store'), projectData([
        'thumbnail' => UploadedFile::fake()->image('wide.jpg', 1600, 900),
        'project_images' => [UploadedFile::fake()->image('good.jpg', 1500, 2000), UploadedFile::fake()->image('square.jpg', 900, 900)],
    ]))->assertSessionHasErrors(['thumbnail', 'project_images.1'])->assertSessionDoesntHaveErrors('project_images.0');
});

test('ordinary photos are accepted and stored as webp', function () {
    $this->post(route('admin.projects.store'), projectData([
        'thumbnail' => UploadedFile::fake()->image('phone.jpg', 1500, 2000),
        'project_images' => [UploadedFile::fake()->image('front.png', 300, 400)],
    ]))->assertSessionHasNoErrors();

    $project = Project::query()->with(['image', 'projectImages'])->firstOrFail();
    expect($project->image->getRawOriginal('path'))->toEndWith('.webp')
        ->and($project->projectImages->first()->getRawOriginal('image'))->toEndWith('.webp');

    $this->post(route('admin.projects.store'), projectData([
        'thumbnail' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf'),
    ]))->assertSessionHasErrors('thumbnail');
});

test('unticking every facility and tag removes them', function () {
    $project = fullProject();

    updateProject($project)->assertSessionHasNoErrors();

    expect(attachments('#103'))->toMatchArray(['facilitable' => 0, 'taggable' => 0, 'project_images' => 2]);
});

test('changing the project id carries every attachment over', function () {
    $project = fullProject();

    updateProject($project, [
        'project_id' => '#104',
        'facilities' => [Facility::firstOrFail()->id],
        'tags' => [Tag::firstOrFail()->id],
    ])->assertSessionHasNoErrors();

    expect(attachments('#104'))->toBe(['project_images' => 2, 'images' => 1, 'details' => 1, 'facilitable' => 1, 'taggable' => 1])
        ->and(array_sum(attachments('#103')))->toBe(0);
});

test('changing the status moves gallery files to the new folder', function () {
    $project = fullProject();
    $disk = Storage::disk('public');
    $disk->put('properties/ongoingProject/someone-else.webp', 'x');

    updateProject($project, ['project_type_id' => typeId('Upcoming')])->assertSessionHasNoErrors();

    foreach ($project->projectImages()->get() as $image) {
        $disk->assertExists('properties/upcomingProject/'.$image->getRawOriginal('image'));
        $disk->assertMissing('properties/ongoingProject/'.$image->getRawOriginal('image'));
    }
    $disk->assertExists('properties/ongoingProject/someone-else.webp');
});

test('a gallery image can be deleted, but only through its own project', function () {
    $project = fullProject();
    $other = createProject(['name' => 'Other', 'project_id' => '#200']);
    $image = $project->projectImages()->firstOrFail();

    $this->delete(route('admin.projects.images.destroy', [$other->id, $image->id]))->assertNotFound();
    $this->delete(route('admin.projects.images.destroy', [$project->id, $image->id]))->assertRedirect();

    Storage::disk('public')->assertMissing('properties/ongoingProject/'.$image->getRawOriginal('image'));
    expect($project->projectImages()->count())->toBe(1);
});

test('deleting a project removes its rows and files', function () {
    $project = fullProject();

    $this->delete(route('admin.projects.destroy', $project->id))->assertRedirect();

    expect(Project::count())->toBe(0)
        ->and(array_sum(attachments('#103')))->toBe(0)
        ->and(Storage::disk('public')->allFiles())->toBe([]);
});

test('projects are listed ten per page, searchable and filterable', function () {
    foreach (range(1, 11) as $number) {
        createProject(['name' => "Project {$number}", 'project_id' => "#P{$number}"]);
    }
    createProject(['name' => 'Rose Garden', 'project_id' => '#R7', 'project_type_id' => typeId('Handover')]);

    $this->get('/admin/projects')->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('admin/resource/index')
        ->has('rows.data', 10)
        ->where('rows.meta.total', 12)
        ->where('rows.data.0.name', 'Rose Garden'));
    $this->get('/admin/projects?search=rose')->assertInertia(fn (Assert $page) => $page->has('rows.data', 1));
    $this->get('/admin/projects?type='.typeId('Handover'))->assertInertia(fn (Assert $page) => $page->has('rows.data', 1));
    $this->get('/admin/projects?page=9')->assertRedirect(url('/admin/projects?page=2'));
});

test('the create and edit screens render', function () {
    $project = fullProject();

    $this->get(route('admin.projects.create'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('admin/projects/form')->where('project', null)->has('types', 3));
    $this->get(route('admin.projects.edit', $project->id))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('values.name', 'Hamid Villa')->where('values.bedroom', '3')->has('project.images', 2));
});

test('guests cannot manage projects', function () {
    auth()->logout();

    $this->get('/admin/projects')->assertRedirect(route('login'));
    $this->post(route('admin.projects.store'), [])->assertRedirect(route('login'));
});
