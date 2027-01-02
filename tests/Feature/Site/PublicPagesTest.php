<?php

use App\Models\Config\PageContent;
use App\Models\Config\ProjectType;
use App\Models\Properties\Project;
use App\Models\Releases\Popup;
use App\Models\User;
use App\Models\Visual\Carousel;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Storage::fake('public');
    $this->seed(DatabaseSeeder::class);
});

test('every public page opens', function () {
    $urls = [
        '/', '/about', '/services', '/directors', '/directors/1', '/managing-director', '/media', '/gallery',
        '/contact', '/career', '/properties', '/upcoming', '/ongoing', '/handover', '/meridian-court',
        '/privacy-policy', '/terms-of-service', '/refund-policy', '/sitemap.xml', '/robots.txt',
    ];

    foreach ($urls as $url) {
        $this->get($url)->assertOk();
    }
});

test('there are no hotel pages and unknown addresses are not found', function () {
    foreach (['/hotels-resorts/demo-project-1', '/buy', '/rent', '/blog', '/no-such-project', '/directors/999'] as $url) {
        $this->get($url)->assertNotFound();
    }
});

test('the home page gets its banners, search options and featured projects', function () {
    $this->get('/')->assertInertia(fn (Assert $page) => $page
        ->component('public/home')
        ->has('slides', 5)
        ->has('search.types', 3)
        ->has('search.locations', 1)
        ->has('featured', 4)
        ->has('testimonials', 3));
});

test('a wide banner gives way to the photo of its project, and a tall one is shown', function () {
    $project = Project::query()->has('projectImages')->with('projectImages')->firstOrFail();
    $photo = asset($project->projectImages->first()->image);
    $banner = fn (int $slot, int $width, int $height, array $values) => Carousel::findOrFail($slot)->forceFill([
        'image' => basename((string) UploadedFile::fake()->image("banner-{$slot}.jpg", $width, $height)->store('home/carousel', 'public')),
        ...$values,
    ])->save();

    $banner(1, 160, 90, ['project_id' => $project->id]);
    $banner(2, 160, 90, ['project_id' => null, 'property_name' => $project->name]);
    $banner(3, 90, 120, ['project_id' => $project->id]);
    $banner(4, 160, 90, ['project_id' => null, 'property_name' => 'No such project']);

    $own = fn (int $slot) => Carousel::findOrFail($slot)->image;
    $this->get('/')->assertInertia(fn (Assert $page) => $page
        ->where('slides.0.image.url', $photo)
        ->where('slides.1.image.url', $photo)
        ->where('slides.2.image.url', $own(3))
        ->where('slides.3.image.url', $own(4)));
});

test('projects are listed upcoming first, then ongoing, then handover', function () {
    $this->get('/properties')->assertInertia(fn (Assert $page) => $page
        ->where('tab', 'all')
        ->where('projects', fn ($projects) => collect($projects)->pluck('status.value')->unique()->values()->all() === ['upcoming', 'ongoing', 'handover']));
    $this->get('/ongoing')->assertInertia(fn (Assert $page) => $page->where('tab', 'ongoing'));
});

test('a project is found by its slug, including punctuated names, and by its old name form', function () {
    $project = Project::firstOrFail();
    $project->name = "Rahman & Co. O'Neil Tower";
    $project->save();

    $this->get('/'.$project->slug)->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('public/projects/show')->where('project.title', $project->name));
    $this->get('/'.rawurlencode("rahman-&-co.-o'neil-tower"))->assertOk();
});

test('a handover project is shown as ready to move', function () {
    $type = ProjectType::where('name', 'Handover Project')->sole();
    $project = Project::where('project_type_id', $type->id)->firstOrFail();

    $this->get('/'.$project->slug)->assertInertia(fn (Assert $page) => $page->where('project.status', 'Ready to Move'));
});

test('a project cannot take the address of a site page', function () {
    $this->actingAs(User::factory()->create());

    foreach (['About', 'Gallery', 'Properties', 'Login', 'Admin'] as $name) {
        $this->post(route('admin.projects.store'), ['name' => $name])->assertSessionHasErrors('name');
    }

    $this->post(route('admin.projects.store'), ['name' => 'About Town'])->assertSessionDoesntHaveErrors('name');
});

test('search engines get titles, structured data and a sitemap that includes directors', function () {
    $this->get('/directors')->assertInertia(fn (Assert $page) => $page
        ->where('seo.robots', fn (string $robots) => str_starts_with($robots, 'index'))
        ->where('seo.json_ld', fn (string $json) => str_contains($json, 'HomeAndConstructionBusiness')));

    PageContent::updateOrCreate(['key' => 'seo'], ['content' => ['about' => ['title' => 'Custom about', 'description' => '']]]);
    $this->get('/about')->assertInertia(fn (Assert $page) => $page->where('seo.title', 'Custom about | '.config('app.name')));

    $this->get('/sitemap.xml')->assertSee(url('/directors/1'))->assertSee(url('/meridian-court'))->assertDontSee('/admin');
});

test('the pop-up is sent only when switched on, with its link', function () {
    $this->get('/')->assertInertia(fn (Assert $page) => $page->where('popup', null));

    Popup::query()->whereKey(1)->update(['isEnabled' => true, 'imagePath' => 'p.webp', 'link' => '/contact']);

    $this->get('/')->assertInertia(fn (Assert $page) => $page->where('popup.link', '/contact'));
});

test('a pop-up link must be a page or a web address', function () {
    $this->actingAs(User::factory()->create());

    foreach (['javascript:alert(1)', '//evil.test', 'contact'] as $link) {
        $this->put(route('admin.popup.update'), ['link' => $link])->assertSessionHasErrors('link');
    }

    $this->put(route('admin.popup.update'), ['link' => '/contact'])->assertSessionHasNoErrors();
});

test('the chat is off without a key', function () {
    config(['services.groq.key' => null]);

    $this->get('/')->assertInertia(fn (Assert $page) => $page->where('chat.enabled', false));
    $this->postJson(route('chatbot'), ['message' => 'Hi'])->assertStatus(503);
});

test('the chat replies, hides failures and is rate limited', function () {
    config(['services.groq.key' => 'test-key']);
    Http::fakeSequence()
        ->push(['choices' => [['message' => ['content' => 'Hello']]]])
        ->push('secret upstream detail', 500)
        ->whenEmpty(Http::response(['choices' => [['message' => ['content' => 'Hi']]]]));

    $this->postJson(route('chatbot'), ['message' => 'Hi'])->assertOk()->assertJson(['reply' => 'Hello']);
    $this->postJson(route('chatbot'), ['message' => 'Hi'])->assertStatus(503)->assertDontSee('secret');

    foreach (range(3, 10) as $attempt) {
        $this->postJson(route('chatbot'), ['message' => 'Hi']);
    }
    $this->postJson(route('chatbot'), ['message' => 'Hi'])->assertTooManyRequests();
});
