<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Mail\JobApplicationReceived;
use App\Models\Career\CareerSetting;
use App\Models\Career\JobApplication;
use App\Models\Career\JobPost;
use App\Services\FieldLimits;
use App\Support\Media;
use App\Support\Seo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CareerController extends Controller
{
    /** Max application submissions per IP per minute. */
    private const APPLY_MAX_ATTEMPTS = 5;

    /** CV upload limit in kilobytes (5 MB). */
    private const CV_MAX_KB = 5120;

    public function index(): Response
    {
        $settings = CareerSetting::current();
        $hero = Media::image($settings->getAttribute('hero_image'));

        return Inertia::render('public/career', [
            'page' => ['overlay_header' => $hero !== null],
            'settings' => [
                'heading' => $settings->getAttribute('heading'),
                'subtitle' => $settings->getAttribute('subtitle'),
                'no_openings_message' => $settings->getAttribute('no_openings_message'),
                'hero' => $hero,
            ],
            'jobs' => JobPost::query()->open()->latest()->orderByDesc('id')->get()->map(fn (JobPost $job): array => [
                ...$job->only(['id', 'title', 'department', 'location', 'job_type', 'vacancies', 'experience', 'salary', 'description']),
                'deadline' => $job->getAttribute('deadline')?->format('j M Y'),
            ]),
            'limits' => [
                'name' => FieldLimits::get('apply.name'),
                'email' => FieldLimits::get('apply.email'),
                'position' => FieldLimits::get('apply.position'),
                'message' => FieldLimits::get('apply.message'),
                'cv_kb' => self::CV_MAX_KB,
            ],
            'seo' => Seo::page('career'),
        ]);
    }

    public function apply(Request $request): RedirectResponse
    {
        $rateKey = 'career-apply:'.$request->ip();

        if (RateLimiter::tooManyAttempts($rateKey, self::APPLY_MAX_ATTEMPTS)) {
            throw ValidationException::withMessages([
                'form' => 'Too many applications submitted. Please try again in '.RateLimiter::availableIn($rateKey).' seconds.',
            ]);
        }
        RateLimiter::hit($rateKey, 60);

        $validated = $request->validate([
            'job_post_id' => [
                'nullable',
                'integer',
                Rule::exists('job_posts', 'id')->where(fn ($query) => $query
                    ->where('is_active', true)
                    ->where(fn ($query) => $query->whereNull('deadline')->orWhereDate('deadline', '>=', today()))),
            ],
            'custom_position' => ['required_without:job_post_id', 'nullable', 'string', FieldLimits::max('apply.position')],
            'name' => ['required', 'string', FieldLimits::max('apply.name')],
            'phone' => ['required', 'string', 'regex:/^01[3-9][0-9]{8}$/'],
            'email' => ['nullable', 'email', FieldLimits::max('apply.email')],
            'message' => ['required', 'string', FieldLimits::max('apply.message')],
            'cv' => ['required', 'file', 'extensions:pdf,docx', 'mimes:pdf,docx', 'max:'.self::CV_MAX_KB],
        ], [
            'job_post_id.exists' => 'The selected position is no longer open. Please choose another.',
            'custom_position.required_without' => 'Please enter the position you are applying for.',
            'phone.regex' => 'Please enter a valid 11-digit Bangladeshi mobile number (e.g. 017XXXXXXXX).',
            'cv.extensions' => 'Your CV must be a PDF or DOCX file.',
            'cv.mimes' => 'Your CV must be a PDF or DOCX file.',
            'cv.max' => 'Your CV must not be larger than 5 MB.',
        ]);

        $jobPost = isset($validated['job_post_id']) ? JobPost::query()->whereKey($validated['job_post_id'])->first() : null;

        $cv = $request->file('cv');
        $storedName = 'cv-'.now()->format('YmdHis').'-'.Str::random(16).'.'.strtolower($cv->getClientOriginalExtension());

        if (! Storage::disk('local')->putFileAs(JobApplication::CV_DIRECTORY, $cv, $storedName)) {
            throw ValidationException::withMessages(['cv' => 'We could not upload your CV. Please try again.']);
        }

        try {
            $application = JobApplication::create([
                'job_post_id' => $jobPost?->id,
                'job_title' => $jobPost?->getAttribute('title') ?? trim((string) $validated['custom_position']),
                'name' => $validated['name'],
                'phone' => $validated['phone'],
                'email' => $validated['email'] ?? null,
                'message' => $validated['message'],
                'cv_path' => $storedName,
                'cv_original_name' => Str::limit($cv->getClientOriginalName(), 250, ''),
            ]);
        } catch (\Throwable $e) {
            // Don't leave an orphaned CV on disk if the record failed to save.
            Storage::disk('local')->delete(JobApplication::CV_DIRECTORY.'/'.$storedName);
            throw $e;
        }

        // Listed job → its own notification email only (no fallback).
        // "Other" position → the default careers email from the Career page settings.
        $recipient = $jobPost
            ? $jobPost->getAttribute('notification_email')
            : CareerSetting::current()->getAttribute('default_email');

        if ($recipient) {
            try {
                Mail::to($recipient)->send(new JobApplicationReceived($application));
            } catch (\Throwable $e) {
                // The application is saved and visible in the CMS; a mail
                // failure must not fail the candidate's submission.
                Log::error('Career application email failed', ['application_id' => $application->id, 'error' => $e->getMessage()]);
            }
        }

        return back();
    }
}
