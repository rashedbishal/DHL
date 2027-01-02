<?php

use App\Models\Config\Director;
use App\Models\Config\LegalPage;
use App\Models\Config\PageContent;
use App\Models\Releases\MediaCoverage;
use App\Models\Releases\Popup;
use App\Models\User;
use App\Models\Visual\Carousel;
use App\Models\Visual\Gallery;
use App\Models\Visual\Testimonial;
use Database\Seeders\PlaceholderContentSeeder;
use Database\Seeders\ReferenceSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Storage::fake('public');
    $this->seed([ReferenceSeeder::class, PlaceholderContentSeeder::class]);
    $this->actingAs(User::factory()->create());
});

function webp(string $name = 'a.webp'): UploadedFile
{
    return UploadedFile::fake()->image($name, 60, 40);
}

function tooBig(): UploadedFile
{
    return UploadedFile::fake()->create('big.webp', 1025, 'image/webp');
}

test('every content screen opens', function () {
    $urls = [
        '/admin/carousel', '/admin/carousel/1/edit', '/admin/media-coverage', '/admin/media-coverage/create',
        '/admin/testimonials', '/admin/testimonials/1/edit', '/admin/gallery', '/admin/gallery/create', '/admin/popup',
        '/admin/legal-pages', '/admin/legal-pages/1/edit', '/admin/page-content/home_about', '/admin/page-content/about_page',
        '/admin/page-content/company_stats', '/admin/page-content/seo', '/admin/services-page', '/admin/directors',
        '/admin/directors/1/edit', '/admin/directors-page', '/admin/career-settings', '/admin/jobs', '/admin/jobs/create',
        '/admin/applications', '/admin/enquiries',
    ];

    foreach ($urls as $url) {
        $this->get($url)->assertOk();
    }
});

test('a carousel slot is edited, replacing its image', function () {
    $old = Carousel::findOrFail(1)->getRawOriginal('image');

    $this->put(route('admin.carousel.update', 1), ['property_name' => 'New', 'description' => 'Text', 'image' => UploadedFile::fake()->image('tall.webp', 60, 80)])
        ->assertSessionHasNoErrors();

    $slot = Carousel::findOrFail(1);
    expect($slot->property_name)->toBe('New');
    Storage::disk('public')->assertMissing("home/carousel/{$old}");
    Storage::disk('public')->assertExists('home/carousel/'.$slot->getRawOriginal('image'));
    $this->post('/admin/carousel', [])->assertMethodNotAllowed();
});

test('a banner that is not 3:4 upright is refused with a clear message', function () {
    $this->put(route('admin.carousel.update', 1), ['property_name' => 'N', 'description' => 'D', 'image' => webp('wide.webp')])
        ->assertSessionHasErrors(['image' => 'wide.webp is 60 × 40 px. Building photos must be 3:4 upright, for example 1500 × 2000 px. Crop the photo to 3:4 and choose it again.']);
});

test('the company values have icons, chosen by staff or standard ones', function () {
    $icons = fn (): array => collect($this->get('/about')->viewData('page')['props']['content']['values'])->pluck('icon')->all();
    $section = PageContent::where('key', 'about_page')->firstOrFail();
    $content = $section->getAttribute('content');
    $content['values'] = array_map(fn (array $value): array => Arr::except($value, 'icon'), $content['values']);
    $section->forceFill(['content' => $content])->save();
    expect($icons())->toBe(['award', 'eye', 'handshake']);

    $content['values'][0]['icon'] = 'gem';
    $section->forceFill(['content' => $content])->save();
    expect($icons())->toBe(['gem', 'eye', 'handshake']);
});

test('oversized images are refused on every content screen', function () {
    $this->put(route('admin.carousel.update', 1), ['property_name' => 'N', 'description' => 'D', 'image' => tooBig()])->assertSessionHasErrors('image');
    $this->post(route('admin.media-coverage.store'), ['image' => tooBig()])->assertSessionHasErrors('image');
    $this->post(route('admin.testimonials.store'), ['image' => tooBig()])->assertSessionHasErrors('image');
    $this->put(route('admin.popup.update'), ['image' => tooBig()])->assertSessionHasErrors('image');
});

test('only one article is featured, and deleting removes its file', function () {
    foreach (['First', 'Second'] as $title) {
        $this->post(route('admin.media-coverage.store'), [
            'media_title' => $title, 'media_type' => 'Newspaper', 'news_hyperlink' => 'https://example.com/a',
            'isFeatured' => true, 'image' => webp(),
        ])->assertSessionHasNoErrors();
    }

    expect(MediaCoverage::where('isFeatured', true)->pluck('media_title')->all())->toBe(['Second']);

    foreach (MediaCoverage::all() as $item) {
        $this->delete(route('admin.media-coverage.destroy', $item->id));
    }
    expect(Storage::disk('public')->allFiles('media'))->toBe([]);
});

test('testimonials are saved and deleted', function () {
    $this->post(route('admin.testimonials.store'), ['name' => 'Client', 'rating' => 4, 'quote' => 'Good.', 'image' => webp()])
        ->assertSessionHasNoErrors();
    $item = Testimonial::where('name', 'Client')->sole();
    $this->put(route('admin.testimonials.update', $item->id), ['name' => 'Client', 'rating' => 9, 'quote' => 'x'])->assertSessionHasErrors('rating');
    $this->delete(route('admin.testimonials.destroy', $item->id));
    expect(Storage::disk('public')->allFiles('testimonials'))->toBe([]);
});

test('videos over the limit are refused', function () {
    $this->post(route('admin.gallery.store'), ['gallery_type' => 2, 'media_type' => '2', 'title' => 'Video', 'gallery_content' => UploadedFile::fake()->create('v.mp4', 10241, 'video/mp4')])
        ->assertSessionHasErrors('gallery_content');
});

test('photos and videos go into their gallery folder and can be removed', function () {
    $this->post(route('admin.gallery.store'), ['gallery_type' => 2, 'media_type' => '1', 'title' => 'Photo', 'gallery_content' => webp()])
        ->assertSessionHasNoErrors();
    $this->post(route('admin.gallery.store'), ['gallery_type' => 2, 'media_type' => '2', 'title' => 'Video', 'gallery_content' => UploadedFile::fake()->create('v.mp4', 100, 'video/mp4')])
        ->assertSessionHasNoErrors();

    expect(Storage::disk('public')->allFiles('gallery/project-inauguration'))->toHaveCount(1)
        ->and(Storage::disk('public')->allFiles('video/project-inauguration'))->toHaveCount(1);

    $this->get('/admin/gallery?search=video')->assertInertia(fn (Assert $page) => $page
        ->has('rows.data', 1)->where('rows.data.0.kind', 'Video'));

    $gallery = Gallery::findOrFail(2);
    $this->delete(route('admin.gallery.destroy', 'image-'.$gallery->images()->sole()->id))->assertRedirect();
    $this->delete(route('admin.gallery.destroy', 'video-'.$gallery->videos()->sole()->id))->assertRedirect();
    expect(Storage::disk('public')->allFiles('gallery'))->toBe([])
        ->and(Storage::disk('public')->allFiles('video'))->toBe([]);
});

test('the pop-up is switched on with an image', function () {
    $this->put(route('admin.popup.update'), ['isEnabled' => true, 'image' => webp()])->assertSessionHasNoErrors();

    expect((bool) Popup::findOrFail(1)->isEnabled)->toBeTrue()
        ->and(Storage::disk('public')->allFiles('popup'))->toHaveCount(1);
});

test('legal page content is sanitised and cannot be blank', function () {
    $page = LegalPage::where('slug', 'privacy-policy')->sole();

    $this->put(route('admin.legal-pages.update', $page->id), ['title' => 'Privacy', 'content' => '<p onclick="x()">Hi</p><script>alert(1)</script>'])
        ->assertSessionHasNoErrors();
    expect($page->fresh()->content)->toBe('<p>Hi</p>');

    $this->put(route('admin.legal-pages.update', $page->id), ['title' => 'Privacy', 'content' => '<p> </p>'])
        ->assertSessionHasErrors('content');
});

test('home, statistics, about and seo content round-trip through their forms', function () {
    foreach (['home_about', 'company_stats', 'about_page', 'seo'] as $key) {
        $values = [];
        $this->get(route('admin.page-content.edit', $key))->assertInertia(function (Assert $page) use (&$values) {
            $values = $page->toArray()['props']['values'];
        });

        if ($key === 'seo') {
            $values['home_title'] = 'Custom title';
        }

        $before = PageContent::get($key);
        $this->put(route('admin.page-content.update', $key), array_filter($values, fn ($value) => $value !== null))
            ->assertSessionHasNoErrors();

        $key === 'seo'
            ? expect(PageContent::get('seo')['home']['title'])->toBe('Custom title')
            : expect(PageContent::get($key))->toEqual($before);
    }
});

test('the about page keeps a photo until a new one is uploaded', function () {
    $values = [];
    $this->get(route('admin.page-content.edit', 'about_page'))->assertInertia(function (Assert $page) use (&$values) {
        $values = array_filter($page->toArray()['props']['values'], fn ($value) => $value !== null);
    });

    $this->put(route('admin.page-content.update', 'about_page'), [...$values, 'md_image_file' => webp('md.png')])->assertSessionHasNoErrors();
    $first = PageContent::get('about_page')['md_image'];
    $this->put(route('admin.page-content.update', 'about_page'), $values);

    expect(PageContent::get('about_page')['md_image'])->toBe($first);
    Storage::disk('public')->assertExists('about/'.$first);
});

test('service lists can be shortened or emptied', function () {
    $this->put(route('admin.services-page.update'), [
        'headline' => 'Services',
        'main_services' => [['icon' => 'building', 'title' => 'One', 'description' => 'D', 'features' => "a\nb"]],
    ])->assertSessionHasNoErrors();

    $content = PageContent::get('services_page');
    expect($content['main_services'])->toHaveCount(1)
        ->and($content['process'])->toBe([]);

    $this->put(route('admin.services-page.update'), ['headline' => 'S', 'process' => [['title' => '']]])
        ->assertSessionHasErrors(['process.0.title', 'process.0.description']);
});

test('directors are managed with their photo', function () {
    $this->post(route('admin.directors.store'), ['name' => 'New Director', 'position' => 'Chair', 'education' => "MBA\nBSc", 'image' => webp()])
        ->assertSessionHasNoErrors();
    $director = Director::where('name', 'New Director')->sole();
    expect($director->sort_order)->toBe(0);
    Storage::disk('public')->assertExists('directors/'.$director->image);

    $this->delete(route('admin.directors.destroy', $director->id));
    expect(Storage::disk('public')->allFiles('directors'))->toBe([]);

    $this->put(route('admin.directors-page.update'), ['headline' => 'Board'])->assertSessionHasNoErrors();
    expect(PageContent::get('directors_page')['headline'])->toBe('Board');
});
