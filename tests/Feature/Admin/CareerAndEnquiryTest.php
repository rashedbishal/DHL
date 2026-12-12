<?php

use App\Models\Career\CareerSetting;
use App\Models\Career\JobApplication;
use App\Models\Career\JobPost;
use App\Models\Inquiry\Contact;
use App\Models\User;
use App\Support\EnquirySpreadsheet;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpSpreadsheet\Cell\DataType;

beforeEach(function () {
    Storage::fake('public');
    Storage::fake('local');
    $this->actingAs(User::factory()->create());
});

/** @param  array<string, mixed>  $overrides */
function jobData(array $overrides = []): array
{
    return [
        'title' => 'Site engineer', 'department' => 'Projects', 'location' => 'Dhaka', 'job_type' => 'Full-time',
        'vacancies' => 2, 'experience' => '3 years', 'salary' => 'Negotiable', 'deadline' => now()->addMonth()->format('Y-m-d'),
        'description' => '<p>Build things</p><script>x</script>', 'notification_email' => 'hr@example.com', 'is_active' => true,
        ...$overrides,
    ];
}

function application(?JobPost $job = null): JobApplication
{
    Storage::disk('local')->put(JobApplication::CV_DIRECTORY.'/cv.pdf', 'pdf');

    return JobApplication::create([
        'job_post_id' => $job?->id, 'job_title' => 'Site engineer', 'name' => 'Candidate', 'phone' => '01700000000',
        'message' => 'Hello', 'cv_path' => 'cv.pdf', 'cv_original_name' => 'My CV.pdf',
    ]);
}

test('job posts are sanitised, toggled and deleted while keeping applications', function () {
    $this->post(route('admin.jobs.store'), jobData())->assertSessionHasNoErrors();
    $job = JobPost::sole();
    expect($job->description)->toBe('<p>Build things</p>');

    $this->post(route('admin.jobs.toggle', $job->id));
    expect($job->fresh()->is_active)->toBeFalse();

    application($job);
    $this->delete(route('admin.jobs.destroy', $job->id));
    expect(JobApplication::sole()->job_post_id)->toBeNull();
});

test('a job post needs its required fields', function () {
    $this->post(route('admin.jobs.store'), jobData(['description' => '<p></p>', 'job_type' => 'Other', 'notification_email' => '']))
        ->assertSessionHasErrors(['job_type', 'notification_email']);
    $this->post(route('admin.jobs.store'), jobData(['description' => '<p></p>']))->assertSessionHasErrors('description');
});

test('an application can be read, its CV downloaded and both deleted', function () {
    $application = application();

    $this->get(route('admin.applications.show', $application->id))->assertOk();
    $this->get(route('admin.applications.cv', $application->id))->assertOk()->assertDownload('My CV.pdf');
    $this->delete(route('admin.applications.destroy', $application->id))->assertRedirect(route('admin.applications.index'));

    Storage::disk('local')->assertMissing(JobApplication::CV_DIRECTORY.'/cv.pdf');
});

test('guests cannot download a CV or export enquiries', function () {
    $application = application();
    auth()->logout();

    $this->get(route('admin.applications.cv', $application->id))->assertRedirect(route('login'));
    $this->get(route('admin.enquiries.export', ['from' => '2026-01-01', 'to' => '2026-01-02']))->assertRedirect(route('login'));
});

test('the career page settings are saved and the banner can be removed', function () {
    $this->put(route('admin.career-settings.update'), ['heading' => 'Join us', 'hero_image' => UploadedFile::fake()->image('h.webp', 60, 30)])
        ->assertSessionHasNoErrors();
    expect(CareerSetting::current()->heading)->toBe('Join us')
        ->and(Storage::disk('public')->allFiles('career'))->toHaveCount(1);

    $this->put(route('admin.career-settings.update'), ['heading' => 'Join us', 'remove_hero_image' => true]);
    expect(Storage::disk('public')->allFiles('career'))->toBe([]);
});

test('enquiries export for a date range, and visitor text never becomes a formula', function () {
    Contact::create(['name' => '=1+1', 'email' => 'a@example.com', 'phone' => '+8801700000000', 'message' => '=HYPERLINK("http://evil.test")']);

    $sheet = EnquirySpreadsheet::build(Contact::all())->getActiveSheet();

    foreach (['B2', 'D2', 'E2'] as $cell) {
        expect($sheet->getCell($cell)->getDataType())->toBe(DataType::TYPE_STRING);
    }

    $today = now()->format('Y-m-d');
    $this->get(route('admin.enquiries.export', ['from' => $today, 'to' => $today]))->assertOk()
        ->assertDownload("enquiries_{$today}_to_{$today}.xlsx");
    $this->get(route('admin.enquiries.export', ['from' => $today, 'to' => '2000-01-01']))->assertSessionHasErrors('to');
    $this->get(route('admin.enquiries.show', Contact::sole()->id))->assertOk();
});
