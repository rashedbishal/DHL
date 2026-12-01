<?php

use App\Models\Faq;
use App\Models\Gallery;
use App\Models\Location;
use App\Models\Media;
use App\Models\Page;
use App\Models\PageSection;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Service;
use App\Models\TeamMember;
use App\Models\Testimonial;
use App\Models\Video;
use App\Support\Settings\SettingsRepository;

/**
 * Create a page whose sections are the given [type, data] pairs, in order.
 *
 * @param  array<int, array{0: string, 1: array<string, mixed>}>  $sections
 */
function pageWithSections(array $sections, bool $homepage = true, string $slug = 'landing'): Page
{
    $page = $homepage ? Page::factory()->homepage()->create() : Page::factory()->create(['slug' => $slug]);

    foreach ($sections as $index => [$type, $data]) {
        PageSection::factory()->for($page)->create(['type' => $type, 'data' => $data, 'sort_order' => $index]);
    }

    return $page;
}

/**
 * @param  array<string, mixed>  $props
 * @return array<int, string>
 */
function structuredDataTypes(array $props): array
{
    return collect(json_decode($props['seo']['json_ld'], true)['@graph'])->pluck('@type')->all();
}

test('property showcases load featured, rental, sale and type-limited listings', function () {
    $type = PropertyType::factory()->create();
    $featured = Property::factory()->featured()->create(['property_type_id' => $type->id]);
    $plain = Property::factory()->create();
    $rental = Property::factory()->forRent()->create();
    Property::factory()->featured()->draft()->create();

    pageWithSections([
        ['properties', ['source' => 'featured']],
        ['properties', ['source' => 'rent']],
        ['properties', ['source' => 'sale', 'limit' => 1]],
        ['properties', ['source' => 'latest', 'property_type_id' => $type->id]],
    ]);

    $this->get('/')->assertInertia(fn ($page) => $page
        ->has('sections.0.data.items', 1)
        ->where('sections.0.data.items.0.id', $featured->id)
        ->has('sections.1.data.items', 1)
        ->where('sections.1.data.items.0.id', $rental->id)
        ->has('sections.2.data.items', 1)
        ->where('sections.2.data.items.0.id', $plain->id)
        ->has('sections.3.data.items', 1)
        ->where('sections.3.data.items.0.id', $featured->id));
});

test('services, testimonials, team and faq sections only show published items', function () {
    $service = Service::factory()->create();
    Service::factory()->create(['is_published' => false]);
    $testimonial = Testimonial::factory()->create();
    Testimonial::factory()->create(['is_published' => false]);
    $member = TeamMember::factory()->create();
    TeamMember::factory()->create(['is_published' => false]);
    $faq = Faq::factory()->create(['category' => 'Buying', 'answer' => 'Yes, **always**.']);
    Faq::factory()->create(['category' => 'Renting']);
    Faq::factory()->create(['category' => 'Buying', 'is_published' => false]);

    pageWithSections([
        ['services', []],
        ['testimonials', []],
        ['team', []],
        ['faq', ['category' => 'Buying']],
    ]);

    $this->get('/')->assertInertia(fn ($page) => $page
        ->has('sections.0.data.items', 1)
        ->where('sections.0.data.items.0.id', $service->id)
        ->has('sections.1.data.items', 1)
        ->where('sections.1.data.items.0.id', $testimonial->id)
        ->has('sections.2.data.items', 1)
        ->where('sections.2.data.items.0.id', $member->id)
        ->has('sections.3.data.items', 1)
        ->where('sections.3.data.items.0.id', $faq->id)
        ->where('sections.3.data.items.0.answer_html', fn (string $html) => str_contains($html, '<strong>always</strong>')));
});

test('section item limits are respected', function () {
    Service::factory()->count(4)->create();

    pageWithSections([['services', ['limit' => 2]]]);

    $this->get('/')->assertInertia(fn ($page) => $page->has('sections.0.data.items', 2));
});

test('project sections can show featured projects only and location sections show featured locations', function () {
    $featured = Project::factory()->create(['is_featured' => true]);
    Project::factory()->create(['is_featured' => false]);
    Project::factory()->create(['is_featured' => true, 'is_published' => false]);

    $city = Location::factory()->create(['is_featured' => true]);
    $area = Location::factory()->create(['parent_id' => $city->id, 'type' => 'area']);
    Property::factory()->create(['location_id' => $area->id]);

    pageWithSections([
        ['projects', ['featured_only' => true]],
        ['projects', ['featured_only' => false, 'limit' => 6]],
        ['locations', []],
    ]);

    $this->get('/')->assertInertia(fn ($page) => $page
        ->has('sections.0.data.items', 1)
        ->where('sections.0.data.items.0.id', $featured->id)
        ->has('sections.1.data.items', 2)
        ->has('sections.2.data.items', 1)
        ->where('sections.2.data.items.0.id', $city->id)
        ->where('sections.2.data.items.0.properties_count', 1));
});

test('gallery sections show the images of a published gallery only', function () {
    [$a, $b] = Media::factory()->count(2)->create();
    $gallery = Gallery::factory()->create();
    $gallery->images()->attach([$b->id => ['sort_order' => 0, 'caption' => 'Terrace'], $a->id => ['sort_order' => 1, 'caption' => null]]);
    $hidden = Gallery::factory()->create(['is_published' => false]);
    $hidden->images()->attach($a->id, ['sort_order' => 0]);

    pageWithSections([
        ['gallery', ['gallery_id' => $gallery->id]],
        ['gallery', ['gallery_id' => $hidden->id]],
    ]);

    $this->get('/')->assertInertia(fn ($page) => $page
        ->has('sections.0.data.items', 2)
        ->where('sections.0.data.items.0.id', $b->id)
        ->where('sections.0.data.items.0.caption', 'Terrace')
        ->has('sections.1.data.items', 0));
});

test('video sections embed published videos and describe those with thumbnails as structured data', function () {
    $thumbnail = Media::factory()->create();
    Video::factory()->create(['title' => 'Harbour tour', 'thumbnail_id' => $thumbnail->id, 'recorded_at' => '2026-01-15', 'duration_seconds' => 90]);
    Video::factory()->create(['source' => 'vimeo', 'external_url' => 'https://vimeo.com/76979871']);
    Video::factory()->create(['is_published' => false]);

    pageWithSections([['videos', []]]);

    $this->get('/')->assertInertia(function ($page) {
        $page->has('sections.0.data.items', 2)
            ->where('sections.0.data.items.0.url', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
            ->where('sections.0.data.items.1.url', 'https://player.vimeo.com/video/76979871?dnt=1');

        $graph = collect(json_decode($page->toArray()['props']['seo']['json_ld'], true)['@graph']);
        $videos = $graph->where('@type', 'VideoObject')->values();

        expect($videos)->toHaveCount(1)
            ->and($videos[0]['name'])->toBe('Harbour tour')
            ->and($videos[0]['duration'])->toBe('PT90S')
            ->and($videos[0]['embedUrl'])->toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    });
});

test('blog sections show the latest published articles', function () {
    Post::factory()->create(['published_at' => now()->subDays(2)]);
    $newest = Post::factory()->create(['published_at' => now()->subHour()]);
    Post::factory()->draft()->create();
    Post::factory()->create(['published_at' => now()->addWeek()]);

    pageWithSections([['blog', ['limit' => 3]]]);

    $this->get('/')->assertInertia(fn ($page) => $page
        ->has('sections.0.data.items', 2)
        ->where('sections.0.data.items.0.id', $newest->id));
});

test('hero sections only include search options when the search is switched on', function () {
    PropertyType::factory()->create();

    pageWithSections([
        ['hero', ['heading' => 'Welcome', 'show_search' => false]],
        ['property_search', []],
    ]);

    $this->get('/')->assertInertia(fn ($page) => $page
        ->where('sections.0.data.search_options', null)
        ->has('sections.1.data.search_options.types', 1));
});

test('contact pages include the map and contact page structured data', function () {
    app(SettingsRepository::class)->save(['map_embed_url' => 'https://www.google.com/maps/embed?pb=!1m18']);

    pageWithSections([['contact', ['show_map' => true]]], homepage: false, slug: 'contact');
    pageWithSections([['contact', ['show_map' => false]]], homepage: false, slug: 'visit-us');

    $this->get('/contact')->assertInertia(function ($page) {
        $page->where('sections.0.data.map_embed_url', 'https://www.google.com/maps/embed?pb=!1m18');

        expect(structuredDataTypes($page->toArray()['props']))->toContain('ContactPage')->toContain('RealEstateAgent');
    });

    $this->get('/visit-us')->assertInertia(fn ($page) => $page->where('sections.0.data.map_embed_url', null));
});

test('ordinary pages are described as web pages, not contact pages', function () {
    pageWithSections([['rich_text', ['body' => 'About us']]], homepage: false, slug: 'about');

    $this->get('/about')->assertInertia(function ($page) {
        expect(structuredDataTypes($page->toArray()['props']))->toContain('WebPage')->not->toContain('ContactPage');
    });
});
