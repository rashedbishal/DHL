<?php

use App\Models\BlogCategory;
use App\Models\Location;
use App\Models\Media;
use App\Models\Page;
use App\Models\PageSection;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Service;
use App\Models\SocialLink;
use App\Models\User;
use App\Support\ErrorPage;
use Database\Seeders\CmsSeeder;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

test('the seeded homepage renders its enabled sections in order', function () {
    $this->seed(CmsSeeder::class);

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('public/page')
            ->where('page.is_homepage', true)
            ->where('page.overlay_header', true)
            ->where('sections.0.type', 'hero')
            ->where('sections.0.data.heading', 'Find a place worth coming home to')
            ->has('sections.0.data.search_options.types')
            ->where('seo.canonical', url('/')));
});

test('disabled sections are not rendered', function () {
    $home = Page::factory()->homepage()->create();
    PageSection::factory()->for($home)->create(['type' => 'rich_text', 'is_enabled' => false]);

    $this->get('/')->assertInertia(fn ($page) => $page->has('sections', 0));
});

test('markdown section content is sanitized before rendering', function () {
    $page = Page::factory()->create(['slug' => 'terms']);
    PageSection::factory()->for($page)->create([
        'type' => 'rich_text',
        'data' => ['body' => "<script>alert(1)</script>\n\n[click](javascript:alert(1)) **safe**", 'width' => 'narrow'],
    ]);

    $this->get('/terms')->assertInertia(function ($inertia) {
        $html = $inertia->toArray()['props']['sections'][0]['data']['body'];

        expect($html)->not->toContain('<script')
            ->and($html)->not->toContain('javascript:')
            ->and($html)->toContain('<strong>safe</strong>');
    });
});

test('unpublished content is not publicly visible', function () {
    $page = Page::factory()->create(['slug' => 'draft-page', 'is_published' => false]);
    $property = Property::factory()->draft()->create();
    $project = Project::factory()->create(['is_published' => false]);
    $post = Post::factory()->draft()->create();
    $scheduled = Post::factory()->create(['published_at' => now()->addWeek()]);
    $service = Service::factory()->create(['is_published' => false]);

    $this->get('/'.$page->slug)->assertNotFound();
    $this->get($property->publicPath())->assertNotFound();
    $this->get($project->publicPath())->assertNotFound();
    $this->get($post->publicPath())->assertNotFound();
    $this->get($scheduled->publicPath())->assertNotFound();
    $this->get($service->publicPath())->assertNotFound();
});

test('public listing and detail pages render', function () {
    $property = Property::factory()->create();
    $project = Project::factory()->create();
    $post = Post::factory()->for(BlogCategory::factory(), 'category')->create();
    $service = Service::factory()->create();

    $this->get('/properties')->assertOk()->assertInertia(fn ($page) => $page->component('public/properties/index'));
    $this->get($property->publicPath())->assertOk()->assertInertia(fn ($page) => $page->component('public/properties/show')->where('property.id', $property->id));
    $this->get($property->propertyType->publicPath())->assertOk();
    $this->get($property->location->publicPath())->assertOk()->assertInertia(fn ($page) => $page->component('public/locations/show'));
    $this->get('/locations')->assertOk();
    $this->get('/projects')->assertOk();
    $this->get($project->publicPath())->assertOk()->assertInertia(fn ($page) => $page->component('public/projects/show'));
    $this->get('/services')->assertOk();
    $this->get($service->publicPath())->assertOk();
    $this->get('/blog')->assertOk();
    $this->get($post->publicPath())->assertOk()->assertInertia(fn ($page) => $page->component('public/blog/show'));
    $this->get($post->category->publicPath())->assertOk();
});

test('property detail lists related published properties only', function () {
    $location = Location::factory()->create();
    $property = Property::factory()->create(['location_id' => $location->id]);
    $related = Property::factory()->create(['location_id' => $location->id]);
    Property::factory()->draft()->create(['location_id' => $location->id]);

    $this->get($property->publicPath())
        ->assertInertia(fn ($page) => $page->has('related', 1)->where('related.0.id', $related->id));
});

test('location counts include listings in nested areas', function () {
    $city = Location::factory()->create(['is_featured' => true]);
    $area = Location::factory()->create(['parent_id' => $city->id, 'type' => 'area']);
    Property::factory()->count(2)->create(['location_id' => $area->id]);
    Property::factory()->draft()->create(['location_id' => $area->id]);

    $this->get('/locations')->assertInertia(fn ($page) => $page
        ->where('locations', fn ($locations) => collect($locations)->firstWhere('id', $city->id)['properties_count'] === 2));

    $this->get($city->publicPath())->assertInertia(fn ($page) => $page->where('properties.meta.total', 2));
});

test('unknown urls render the branded 404 page', function () {
    $this->get('/this/does/not/exist')
        ->assertNotFound()
        ->assertInertia(fn ($page) => $page->component('public/error')->where('status', 404)->where('seo.robots', 'noindex,follow'));
});

test('the homepage renders without sections when no published homepage exists', function () {
    $this->get('/')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('public/page')->has('sections', 0)->where('page.overlay_header', false));

    $home = Page::factory()->homepage()->create(['is_published' => false]);
    PageSection::factory()->for($home)->create(['type' => 'rich_text']);

    $this->get('/')->assertOk()->assertInertia(fn ($page) => $page->has('sections', 0));
});

test('project pages list only published linked properties and expose the video and brochure', function () {
    $brochure = Media::factory()->document()->create();
    $project = Project::factory()->create(['video_url' => 'https://youtu.be/dQw4w9WgXcQ', 'brochure_id' => $brochure->id]);
    $listed = Property::factory()->create(['project_id' => $project->id]);
    Property::factory()->draft()->create(['project_id' => $project->id]);
    Property::factory()->create();

    $this->get($project->publicPath())
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('public/projects/show')
            ->has('properties', 1)
            ->where('properties.0.id', $listed->id)
            ->where('project.video.url', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
            ->where('project.brochure_url', $brochure->url()));
});

test('a property type page only lists properties of that type', function () {
    $villa = PropertyType::factory()->create();
    $match = Property::factory()->create(['property_type_id' => $villa->id]);
    Property::factory()->create();

    $this->get($villa->publicPath())
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('public/properties/index')
            ->where('heading', $villa->name)
            ->where('lockedFilters', ['type'])
            ->has('properties.data', 1)
            ->where('properties.data.0.id', $match->id));
});

test('unknown property types and blog categories return 404', function () {
    $this->get('/properties/type/does-not-exist')->assertNotFound();
    $this->get('/blog/category/does-not-exist')->assertNotFound();
});

test('forbidden pages render the branded error page', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('admin.admins.index'))
        ->assertForbidden()
        ->assertInertia(fn ($page) => $page->component('public/error')->where('status', 403)->where('seo.robots', 'noindex,follow'));
});

test('an expired session sends the visitor back with a message instead of an error page', function () {
    $response = ErrorPage::render(new Response('', 419), Request::create('/contact', 'POST'));

    expect($response->isRedirect())->toBeTrue()
        ->and(session('status'))->toBe('Your session expired. Please try again.');
});

test('only active social links are shared with the site', function () {
    SocialLink::factory()->create(['platform' => 'instagram', 'url' => 'https://instagram.com/agency']);
    SocialLink::factory()->create(['platform' => 'facebook', 'url' => 'https://facebook.com/agency', 'is_active' => false]);

    $this->get('/')->assertInertia(fn ($page) => $page
        ->has('site.social', 1)
        ->where('site.social.0.platform', 'instagram')
        ->where('site.social.0.label', 'Instagram'));
});
