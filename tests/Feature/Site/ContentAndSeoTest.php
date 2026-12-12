<?php

use App\Models\Career\JobApplication;
use App\Models\Career\JobPost;
use App\Models\Config\PageContent;
use App\Models\Properties\Project;
use App\Models\User;
use App\Services\FieldLimits;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Storage::fake('public');
    Storage::fake('local');
    $this->seed(DatabaseSeeder::class);
});

/** The values a page-content form is filled with, ready to send back. */
function formValues(string $key): array
{
    $values = [];
    test()->get(route('admin.page-content.edit', $key))->assertInertia(function (Assert $page) use (&$values) {
        $values = array_filter($page->toArray()['props']['values'], fn ($value) => $value !== null);
    });

    return $values;
}

test('the server HTML carries title, description and canonical without JavaScript', function () {
    $this->get('/about')->assertOk()
        ->assertSee('<title>About us | '.config('app.name').'</title>', false)
        ->assertSee('name="description"', false)
        ->assertSee('rel="canonical" href="'.url('/about').'"', false);
});

test('each project tab and legal page has its own title', function () {
    $titles = [
        '/properties' => 'Properties', '/upcoming' => 'Upcoming projects', '/ongoing' => 'Ongoing projects',
        '/handover' => 'Handed-over projects', '/refund-policy' => 'Refund Policy',
    ];

    foreach ($titles as $url => $title) {
        $this->get($url)->assertInertia(fn (Assert $page) => $page->where('seo.title', $title.' | '.config('app.name')));
    }
});

test('a project page describes the place and cannot break out of the schema script', function () {
    Project::where('project_id', 'DEMO-1')->sole()->forceFill(['description' => 'A </script><script>alert(1)</script> home'])->save();

    $this->get('/meridian-court')
        ->assertDontSee('<script>alert(1)', false)
        ->assertInertia(fn (Assert $page) => $page->where('seo.json_ld', fn (string $json) => str_contains($json, 'ApartmentComplex')
            && str_contains($json, 'BreadcrumbList') && ! str_contains($json, '</script>')));
});

test('error pages stay out of search results', function () {
    $this->get('/no-such-project')->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->where('seo.robots', 'noindex, nofollow')->where('seo.json_ld', null));
});

test('the home headline and search statistics reach the home page', function () {
    $this->actingAs(User::factory()->create());
    $this->put(route('admin.page-content.update', 'home_about'), [...formValues('home_about'), 'hero_headline' => '  Build with us  '])
        ->assertSessionHasNoErrors();
    $stats = formValues('company_stats');
    $stats['search_stats'][2]['label'] = 'Edited label';
    $this->put(route('admin.page-content.update', 'company_stats'), $stats)->assertSessionHasNoErrors();

    $this->get('/')->assertInertia(fn (Assert $page) => $page
        ->where('headline', 'Build with us')
        ->where('search.stats.2.label', 'Edited label'));

    $this->put(route('admin.page-content.update', 'home_about'), [...formValues('home_about'), 'hero_headline' => str_repeat('a', 121)])
        ->assertSessionHasErrors('hero_headline');
});

test('over-long seo titles are rejected', function () {
    $this->actingAs(User::factory()->create());

    $this->put(route('admin.page-content.update', 'seo'), ['home_title' => str_repeat('a', 61)])->assertSessionHasErrors('home_title');
});

test('the managing director page shows the CMS text and photo', function () {
    $this->actingAs(User::factory()->create());
    $this->put(route('admin.page-content.update', 'about_page'), [
        ...formValues('about_page'),
        'md_name' => 'Jane Doe',
        'md_message_body' => "First.\n\nSecond.",
        'md_image_file' => UploadedFile::fake()->image('md.jpg'),
    ])->assertSessionHasNoErrors();
    $image = PageContent::get('about_page')['md_image'];

    $this->get('/managing-director')->assertInertia(fn (Assert $page) => $page
        ->where('md.name', 'Jane Doe')
        ->where('md.body', "First.\n\nSecond.")
        ->where('md.photo.url', asset('storage/about/'.$image)));
});

test('contact and chat limits are enforced', function () {
    $contact = ['name' => 'A', 'email' => 'a@example.com', 'phone' => '01712345678'];

    $this->post(route('contact.store'), [...$contact, 'message' => str_repeat('a', FieldLimits::get('contact.message') + 1)])
        ->assertSessionHasErrors('message');
    $this->postJson(route('chatbot'), ['message' => str_repeat('a', FieldLimits::get('chat.message') + 1)])
        ->assertJsonValidationErrors('message');
});

test('only open jobs are listed', function () {
    foreach (['Open' => [], 'Closed' => ['is_active' => false], 'Expired' => ['deadline' => now()->subDay()]] as $title => $attributes) {
        JobPost::create(['title' => $title, 'description' => '<p>x</p>', 'is_active' => true, ...$attributes]);
    }

    $this->get('/career')->assertInertia(fn (Assert $page) => $page->has('jobs', 1)->where('jobs.0.title', 'Open'));
});

test('an application needs a position, accepts docx and limits the CV size', function () {
    Mail::fake();
    $base = ['name' => 'Candidate', 'phone' => '01712345678', 'message' => 'Hi'];
    $docx = UploadedFile::fake()->create('cv.docx', 10, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    $this->post(route('career.apply'), [...$base, 'cv' => $docx])->assertSessionHasErrors('custom_position');
    $this->post(route('career.apply'), [...$base, 'custom_position' => 'X', 'cv' => UploadedFile::fake()->create('cv.pdf', 5121, 'application/pdf')])
        ->assertSessionHasErrors('cv');
    $this->post(route('career.apply'), [...$base, 'custom_position' => 'X', 'cv' => $docx])->assertSessionHasNoErrors();

    // No careers address is set, so nothing is emailed.
    expect(JobApplication::sole()->email)->toBeNull();
    Mail::assertNothingSent();
});

test('an application survives a mail failure', function () {
    $job = JobPost::create(['title' => 'Engineer', 'description' => '<p>x</p>', 'is_active' => true, 'notification_email' => 'hr@example.com']);
    Mail::shouldReceive('to')->andThrow(new RuntimeException('smtp down'));

    $this->post(route('career.apply'), [
        'job_post_id' => $job->id, 'name' => 'C', 'phone' => '01712345678', 'message' => 'Hi',
        'cv' => UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf'),
    ])->assertSessionHasNoErrors();

    expect(JobApplication::count())->toBe(1);
});

test('project dates are kept exactly as typed', function () {
    Project::where('project_id', 'DEMO-1')->sole()
        ->forceFill(['construction_start_date' => 'Late 2027', 'handover_date' => '06 Mar 2029'])->save();

    $this->get('/meridian-court')->assertInertia(fn (Assert $page) => $page
        ->where('project.construction_start_date', 'Late 2027')
        ->where('project.handover_date', '06 Mar 2029'));
});
