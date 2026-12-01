<?php

use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\Property;
use App\Models\Redirect;
use App\Models\SeoMeta;
use App\Models\User;
use App\Support\Settings\SettingsRepository;

test('property pages render meta tags, canonical url and listing structured data in the html', function () {
    $property = Property::factory()->create(['title' => 'Harbour Loft', 'short_description' => 'Light-filled loft by the water.', 'price' => 750000, 'currency' => 'USD']);

    $response = $this->get($property->publicPath())->assertOk();

    $response->assertSee('<meta data-inertia="description" name="description" content="Light-filled loft by the water.">', false)
        ->assertSee('<link data-inertia="canonical" rel="canonical" href="'.url($property->publicPath()).'">', false)
        ->assertSee('<meta data-inertia="robots" name="robots" content="index,follow,max-image-preview:large">', false)
        ->assertSee('property="og:title" content="Harbour Loft — '.$property->location->name.'"', false);

    preg_match('#<script data-inertia="json-ld" type="application/ld\+json">(.*?)</script>#s', $response->getContent(), $matches);
    $graph = collect(json_decode($matches[1], true)['@graph']);

    $listing = $graph->firstWhere('@type', 'RealEstateListing');
    expect($listing['name'])->toBe('Harbour Loft')
        ->and($listing['offers']['price'])->toEqual(750000)
        ->and($listing['offers']['priceCurrency'])->toBe('USD')
        ->and($graph->firstWhere('@type', 'BreadcrumbList')['itemListElement'])->toHaveCount(4)
        ->and($graph->pluck('@type'))->not->toContain('AggregateRating');
});

test('properties without a price do not output a fabricated offer', function () {
    $property = Property::factory()->create(['price' => null]);

    $this->get($property->publicPath())->assertDontSee('"@type":"Offer"', false);
});

test('per-page seo overrides take effect, including noindex', function () {
    $page = Page::factory()->create(['title' => 'Investors', 'slug' => 'investors']);
    $image = Media::factory()->create();
    $page->saveSeo([...SeoMeta::formData(null), 'meta_title' => 'Investor Relations', 'meta_description' => 'Reports and contacts.', 'robots_index' => false, 'og_image_id' => $image->id]);

    $this->get('/investors')->assertInertia(fn ($inertia) => $inertia
        ->where('seo.title', 'Investor Relations')
        ->where('seo.description', 'Reports and contacts.')
        ->where('seo.robots', 'noindex,follow')
        ->where('seo.og.image', $image->url()));
});

test('structured data cannot break out of its script element', function () {
    $property = Property::factory()->create(['title' => 'Villa </script><script>alert(1)</script>']);

    $html = $this->get($property->publicPath())->getContent();

    expect($html)->not->toContain('</script><script>alert(1)');
});

test('the global indexing switch noindexes every page and blocks crawling', function () {
    app(SettingsRepository::class)->save(['seo_allow_indexing' => false]);

    $this->get('/properties')->assertInertia(fn ($page) => $page->where('seo.robots', 'noindex,follow'));
    $this->get('/robots.txt')->assertOk()->assertSee("Disallow: /\n", false);
});

test('robots.txt points to the sitemap and blocks the admin area', function () {
    $this->get('/robots.txt')
        ->assertOk()
        ->assertHeader('Content-Type', 'text/plain; charset=UTF-8')
        ->assertSee('Disallow: /admin')
        ->assertSee('Sitemap: '.url('/sitemap.xml'));
});

test('the sitemap lists published, indexable content only', function () {
    $published = Property::factory()->create();
    $draft = Property::factory()->draft()->create();
    $hidden = Property::factory()->create();
    $hidden->saveSeo([...SeoMeta::formData(null), 'robots_index' => false]);
    $post = Post::factory()->create();
    $page = Page::factory()->create(['slug' => 'about-us']);

    $response = $this->get('/sitemap.xml')->assertOk()->assertHeader('Content-Type', 'application/xml; charset=UTF-8');

    $response->assertSee(url($published->publicPath()))
        ->assertSee(url($post->publicPath()))
        ->assertSee(url('/about-us'))
        ->assertSee(url($published->location->publicPath()))
        ->assertDontSee(url($draft->publicPath()))
        ->assertDontSee(url($hidden->publicPath()));

    expect(simplexml_load_string($response->getContent()))->not->toBeFalse();
});

test('filtered listings are noindexed and canonicalised to the clean url', function () {
    $this->get('/properties?beds=2')->assertInertia(fn ($page) => $page
        ->where('seo.robots', 'noindex,follow')
        ->where('seo.canonical', url('/properties')));

    Property::factory()->count(13)->create();

    $this->get('/properties?page=2')->assertInertia(fn ($page) => $page
        ->where('seo.robots', 'index,follow,max-image-preview:large')
        ->where('seo.canonical', url('/properties').'?page=2')
        ->where('seo.title', 'Properties for sale and rent — Page 2 | Your Agency'));
});

test('cms redirects issue the configured status and count hits', function () {
    $redirect = Redirect::factory()->create(['from_path' => '/old-listings', 'to_path' => '/properties', 'status_code' => 301]);

    $this->get('/old-listings')->assertStatus(301)->assertRedirect(url('/properties'));

    expect($redirect->fresh()->hits)->toBe(1);
});

test('redirect chains are flattened when a slug changes twice', function () {
    $property = Property::factory()->create(['slug' => 'first']);
    $property->update(['slug' => 'second']);
    $property->update(['slug' => 'third']);

    expect(Redirect::query()->where('from_path', '/properties/first')->value('to_path'))->toBe('/properties/third')
        ->and(Redirect::query()->where('from_path', '/properties/second')->value('to_path'))->toBe('/properties/third');

    $property->update(['slug' => 'first']);

    expect(Redirect::query()->where('from_path', '/properties/first')->exists())->toBeFalse();
    $this->get('/properties/first')->assertOk();
});

test('extra robots.txt rules from settings are included', function () {
    app(SettingsRepository::class)->save(['robots_txt_extra' => "User-agent: GPTBot\nDisallow: /"]);

    $this->get('/robots.txt')->assertOk()->assertSee("User-agent: GPTBot\nDisallow: /", false);
});

test('cms redirects keep the query string and support external targets', function () {
    Redirect::factory()->create(['from_path' => '/old-search', 'to_path' => '/properties', 'status_code' => 302]);
    Redirect::factory()->create(['from_path' => '/partner', 'to_path' => 'https://partner.example.com/offers?ref=site', 'status_code' => 301]);

    $this->get('/old-search?beds=2')->assertStatus(302)->assertRedirect(url('/properties').'?beds=2');

    // A target that already has a query string is used as-is.
    $this->get('/partner?utm=x')->assertStatus(301)->assertRedirect('https://partner.example.com/offers?ref=site');
});

test('cms redirects never override existing pages or non-GET requests', function () {
    $existing = Redirect::factory()->create(['from_path' => '/properties', 'to_path' => '/rent']);

    $this->get('/properties')->assertOk();

    $missing = Redirect::factory()->create(['from_path' => '/admin/inquiries/999999', 'to_path' => '/']);

    $this->actingAs(User::factory()->create())->delete('/admin/inquiries/999999')->assertNotFound();

    expect($existing->fresh()->hits)->toBe(0)
        ->and($missing->fresh()->hits)->toBe(0);
});
