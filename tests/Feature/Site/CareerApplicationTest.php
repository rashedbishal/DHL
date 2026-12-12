<?php

use App\Mail\JobApplicationReceived;
use App\Models\Career\CareerSetting;
use App\Models\Career\JobApplication;
use App\Models\Career\JobPost;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    Mail::fake();
});

/** @param  array<string, mixed>  $overrides */
function apply(array $overrides = [])
{
    return test()->post(route('career.apply'), [
        'name' => 'Candidate', 'phone' => '01712345678', 'message' => 'Hello', 'custom_position' => 'Architect',
        'cv' => UploadedFile::fake()->create('My CV.pdf', 100, 'application/pdf'),
        ...$overrides,
    ]);
}

function openJob(array $overrides = []): JobPost
{
    return JobPost::create([
        'title' => 'Engineer', 'description' => '<p>x</p>', 'notification_email' => 'hr@example.com',
        'is_active' => true, 'deadline' => now()->addWeek(), ...$overrides,
    ]);
}

test('an application for a listed job is saved privately and emailed to that job', function () {
    apply(['job_post_id' => openJob()->id, 'custom_position' => ''])->assertSessionHasNoErrors();

    $application = JobApplication::sole();
    expect($application->job_title)->toBe('Engineer');
    Storage::disk('local')->assertExists($application->cvStoragePath());
    Mail::assertSent(JobApplicationReceived::class, fn ($mail) => $mail->hasTo('hr@example.com'));
});

test('an unlisted position is emailed to the careers address', function () {
    CareerSetting::current()->update(['default_email' => 'careers@example.com']);
    apply()->assertSessionHasNoErrors();

    Mail::assertSent(JobApplicationReceived::class, fn ($mail) => $mail->hasTo('careers@example.com'));
});

test('closed jobs, bad phone numbers and other file types are rejected', function () {
    apply(['job_post_id' => openJob(['deadline' => now()->subDay()])->id])->assertSessionHasErrors('job_post_id');
    apply(['phone' => '12345'])->assertSessionHasErrors('phone');
    apply(['cv' => UploadedFile::fake()->create('cv.exe', 10, 'application/octet-stream')])->assertSessionHasErrors('cv');

    expect(JobApplication::count())->toBe(0);
});

test('applications are rate limited', function () {
    foreach (range(1, 5) as $attempt) {
        apply();
    }

    apply()->assertSessionHasErrors('form');
});
