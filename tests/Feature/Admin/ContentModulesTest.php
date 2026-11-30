<?php

use App\Models\BlogCategory;
use App\Models\Faq;
use App\Models\Gallery;
use App\Models\Location;
use App\Models\Media;
use App\Models\Post;
use App\Models\Project;
use App\Models\Service;
use App\Models\SocialLink;
use App\Models\TeamMember;
use App\Models\Testimonial;
use App\Models\User;
use App\Models\Video;
use Illuminate\Database\Eloquent\Model;

beforeEach(function () {
    $this->admin = User::factory()->create();
});

dataset('modules', [
    'services' => ['services', Service::class, ['title' => 'Valuation', 'summary' => 'Accurate valuations', 'is_published' => true], ['title' => 'Valuations']],
    'testimonials' => ['testimonials', Testimonial::class, ['author_name' => 'A. Client', 'quote' => 'Great service', 'is_published' => true], ['author_name' => 'B. Client']],
    'team members' => ['team-members', TeamMember::class, ['name' => 'Sam Agent', 'position' => 'Director', 'is_published' => true], ['position' => 'Partner']],
    'faqs' => ['faqs', Faq::class, ['question' => 'Do you charge fees?', 'answer' => 'No.', 'is_published' => true], ['answer' => 'Yes, a small fee.']],
    'videos' => ['videos', Video::class, ['title' => 'Tour', 'source' => 'youtube', 'external_url' => 'https://youtu.be/dQw4w9WgXcQ', 'is_published' => true], ['title' => 'Walkthrough']],
    'blog categories' => ['blog-categories', BlogCategory::class, ['name' => 'Market news'], ['name' => 'Market updates']],
    'posts' => ['posts', Post::class, ['title' => 'Buying guide', 'body' => '## Steps', 'is_published' => true], ['title' => 'Buying guide 2026']],
    'social links' => ['social-links', SocialLink::class, ['platform' => 'instagram', 'url' => 'https://instagram.com/agency', 'is_active' => true], ['platform' => 'facebook', 'url' => 'https://facebook.com/agency']],
    'locations' => ['locations', Location::class, ['name' => 'Gulshan', 'type' => 'area'], ['name' => 'Gulshan 2']],
    'projects' => ['projects', Project::class, ['title' => 'River Park', 'status' => 'upcoming', 'currency' => 'USD', 'is_published' => true], ['title' => 'River Park Phase 2']],
]);

test('each content module supports create, edit, update and delete', function (string $uri, string $model, array $create, array $update) {
    /** @var class-string<Model> $model */
    $this->actingAs($this->admin)->get(route("admin.{$uri}.index"))->assertOk();
    $this->actingAs($this->admin)->get(route("admin.{$uri}.create"))->assertOk();

    $this->actingAs($this->admin)->post(route("admin.{$uri}.store"), $create)->assertSessionHasNoErrors()->assertRedirect();
    $record = $model::query()->sole();

    $this->actingAs($this->admin)->get(route("admin.{$uri}.edit", $record->getKey()))->assertOk();
    $this->actingAs($this->admin)->put(route("admin.{$uri}.update", $record->getKey()), [...$create, ...$update])->assertSessionHasNoErrors();

    foreach ($update as $attribute => $value) {
        expect((string) $record->fresh()->getAttribute($attribute) === $value || $record->fresh()->getAttribute($attribute)?->value === $value)->toBeTrue();
    }

    $this->actingAs($this->admin)->delete(route("admin.{$uri}.destroy", $record->getKey()))->assertRedirect(route("admin.{$uri}.index"));
    expect($model::query()->count())->toBe(0);
})->with('modules');

test('each content module rejects an empty submission', function (string $uri, string $model) {
    $this->actingAs($this->admin)->post(route("admin.{$uri}.store"), [])->assertSessionHasErrors();

    expect($model::query()->count())->toBe(0);
})->with('modules');

test('gallery images keep their order and captions', function () {
    [$a, $b] = Media::factory()->count(2)->create();

    $this->actingAs($this->admin)->post(route('admin.galleries.store'), [
        'title' => 'Penthouse',
        'is_published' => true,
        'items' => [['media_id' => $b->id, 'caption' => 'Terrace'], ['media_id' => $a->id, 'caption' => null]],
    ])->assertRedirect();

    $gallery = Gallery::query()->with('images')->sole();

    expect($gallery->images->pluck('id')->all())->toBe([$b->id, $a->id])
        ->and($gallery->images->first()->pivot->caption)->toBe('Terrace');
});

test('a location cannot be nested inside its own descendant', function () {
    $city = Location::factory()->create();
    $area = Location::factory()->create(['parent_id' => $city->id, 'type' => 'area']);

    $this->actingAs($this->admin)
        ->put(route('admin.locations.update', $city->id), ['name' => $city->name, 'type' => 'city', 'parent_id' => $area->id])
        ->assertSessionHasErrors(['parent_id' => 'A location cannot be nested inside itself or one of its sub-locations.']);
});

test('external links must use http or https', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.social-links.store'), ['platform' => 'x', 'url' => 'javascript:alert(document.cookie)'])
        ->assertSessionHasErrors('url');

    expect(SocialLink::query()->count())->toBe(0);
});

test('posts record their author', function () {
    $this->actingAs($this->admin)->post(route('admin.posts.store'), ['title' => 'Hello', 'body' => 'World'])->assertRedirect();

    expect(Post::query()->sole()->author_id)->toBe($this->admin->id);
});

test('menus are saved with nested links', function () {
    $this->actingAs($this->admin)->put(route('admin.menus.update', 'header'), [
        'items' => [
            ['label' => 'Buy', 'url' => '/buy', 'new_tab' => false, 'children' => [['label' => 'Villas', 'url' => '/properties/type/villa', 'new_tab' => false]]],
            ['label' => 'Blog', 'url' => 'https://example.com/blog', 'new_tab' => true, 'children' => []],
        ],
    ])->assertRedirect();

    $this->get('/')->assertInertia(fn ($page) => $page
        ->where('site.menus.header.0.label', 'Buy')
        ->where('site.menus.header.0.children.0.url', '/properties/type/villa')
        ->where('site.menus.header.1.new_tab', true));
});

test('menu links reject script urls and unknown menu locations', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.menus.update', 'header'), ['items' => [['label' => 'Bad', 'url' => 'javascript:alert(1)', 'children' => []]]])
        ->assertSessionHasErrors('items.0.url');

    $this->actingAs($this->admin)->get(route('admin.menus.edit', 'sidebar'))->assertNotFound();
});
