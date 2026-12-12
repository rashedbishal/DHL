<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Career\JobPost;
use App\Services\FieldLimits;
use App\Services\RichTextSanitizer;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Response;

class JobPostController extends Controller
{
    use ListsRecords, SavesContent;

    private const META = [
        'title' => 'Job posts',
        'singular' => 'Job post',
        'description' => 'Open positions on the Career page.',
        'route' => 'admin.jobs',
    ];

    private const TEXT = ['title', 'department', 'location', 'job_type', 'vacancies', 'experience', 'salary', 'deadline', 'notification_email'];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $jobs = JobPost::query()
            ->withCount('applications')
            ->when($search !== '', fn ($query) => $query->where('title', 'like', "%{$search}%"))
            ->latest()
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $jobs, self::META, [
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'department', 'label' => 'Department', 'type' => 'muted'],
            ['key' => 'deadline', 'label' => 'Deadline', 'type' => 'muted'],
            ['key' => 'applications', 'label' => 'Applications', 'type' => 'number'],
            ['key' => 'active', 'label' => 'Active', 'type' => 'boolean'],
        ], fn (JobPost $job): array => [
            'title' => $job->getAttribute('title'),
            'department' => $job->getAttribute('department'),
            'deadline' => $job->getAttribute('deadline')?->format('j M Y'),
            'applications' => $job->getAttribute('applications_count'),
            'active' => (bool) $job->getAttribute('is_active'),
            'action' => [
                'label' => $job->getAttribute('is_active') ? 'Deactivate' : 'Activate',
                'url' => route('admin.jobs.toggle', $job->id, absolute: false),
            ],
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(JobPost::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $payload = $this->payload($request);
        $job = new JobPost;

        return $this->attempt(fn () => $job->fill($payload)->save(), 'Job post added.')
            ? to_route('admin.jobs.edit', $job->id)
            : back();
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $job = JobPost::query()->findOrFail($id);
        $payload = $this->payload($request);
        $this->attempt(fn () => $job->update($payload), 'Job post saved.');

        return back();
    }

    public function toggle(int $id): RedirectResponse
    {
        $job = JobPost::query()->findOrFail($id);
        $job->setAttribute('is_active', ! $job->getAttribute('is_active'));
        $job->save();
        $this->toast($job->getAttribute('is_active') ? 'Job post activated.' : 'Job post deactivated.');

        return back();
    }

    /** Applications are kept: each one stores its own job title. */
    public function destroy(int $id): RedirectResponse
    {
        JobPost::query()->findOrFail($id)->delete();
        $this->toast('Job post deleted.');

        return $this->afterDelete('admin.jobs');
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request): array
    {
        $text = ['required', 'string', FieldLimits::max('career.job_text')];

        $request->validate([
            'title' => $text,
            'department' => $text,
            'location' => $text,
            'job_type' => ['required', 'string', Rule::in(JobPost::JOB_TYPES)],
            'vacancies' => ['required', 'integer', 'min:1', 'max:9999'],
            'experience' => $text,
            'salary' => $text,
            'deadline' => ['required', 'date'],
            'description' => ['required', 'string', 'max:100000'],
            'notification_email' => ['required', 'email', FieldLimits::max('career.email')],
            'is_active' => ['required', 'boolean'],
        ]);

        $description = RichTextSanitizer::clean($request->input('description'));

        if (RichTextSanitizer::isBlank($description)) {
            throw ValidationException::withMessages(['description' => 'The job description field is required.']);
        }

        return [...$request->only(self::TEXT), 'description' => $description, 'is_active' => $request->boolean('is_active')];
    }

    private function form(?JobPost $job): Response
    {
        $text = fn (string $name, string $label): array => Field::make('text', $name, $label, 'career.job_text', true);
        $values = [];

        foreach (self::TEXT as $key) {
            $values[$key] = (string) $job?->getAttribute($key);
        }

        $values['deadline'] = (string) $job?->getAttribute('deadline')?->format('Y-m-d');
        $values['description'] = (string) $job?->getAttribute('description');
        $values['is_active'] = $job ? (bool) $job->getAttribute('is_active') : true;

        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Job post', 'description' => self::META['description'], 'index' => route('admin.jobs.index', absolute: false)],
            $job ? ['id' => $job->id, 'title' => $job->getAttribute('title'), 'can_delete' => true] : null,
            [['title' => 'Job post', 'fields' => [
                $text('title', 'Title'),
                $text('department', 'Department'),
                $text('location', 'Location'),
                Field::select('job_type', 'Job type', array_combine(JobPost::JOB_TYPES, JobPost::JOB_TYPES), true),
                Field::make('number', 'vacancies', 'Vacancies', required: true, min_value: 1, max_value: 9999),
                $text('experience', 'Experience'),
                $text('salary', 'Salary'),
                Field::make('date', 'deadline', 'Deadline', required: true),
                Field::make('email', 'notification_email', 'Send applications to', 'career.email', true),
                Field::make('boolean', 'is_active', 'Active (shown on the Career page)'),
                Field::make('richtext', 'description', 'Description', required: true),
            ]]],
            $values,
            $job ? null : route('admin.jobs.store', absolute: false),
        );
    }
}
