<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Controller;
use App\Models\Career\JobApplication;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class JobApplicationController extends Controller
{
    use ListsRecords;

    private const META = [
        'title' => 'Applications',
        'singular' => 'Application',
        'description' => 'Job applications sent from the Career page.',
        'route' => 'admin.applications',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $applications = JobApplication::query()
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('job_title', 'like', "%{$search}%")))
            ->latest()
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $applications, self::META, [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'job', 'label' => 'Position', 'type' => 'muted'],
            ['key' => 'phone', 'label' => 'Phone', 'type' => 'muted'],
            ['key' => 'received', 'label' => 'Received', 'type' => 'muted'],
        ], fn (JobApplication $application): array => [
            'name' => $application->getAttribute('name'),
            'job' => $application->getAttribute('job_title'),
            'phone' => $application->getAttribute('phone'),
            'received' => $application->created_at?->format('j M Y'),
        ], capabilities: ['create' => false, 'row_link' => 'show']);
    }

    public function show(int $id): Response
    {
        $application = JobApplication::query()->findOrFail($id);

        return Inertia::render('admin/record', [
            'title' => $application->getAttribute('name'),
            'back' => ['title' => 'Applications', 'url' => route('admin.applications.index', absolute: false)],
            'rows' => [
                ['label' => 'Position', 'value' => $application->getAttribute('job_title')],
                ['label' => 'Phone', 'value' => $application->getAttribute('phone')],
                ['label' => 'Email', 'value' => $application->getAttribute('email') ?: 'Not provided'],
                ['label' => 'Received', 'value' => $application->created_at?->format('j M Y, g:i A')],
            ],
            'body' => ['label' => 'Cover letter', 'text' => $application->getAttribute('message')],
            'download' => ['label' => 'Download CV', 'url' => route('admin.applications.cv', $application->id, absolute: false)],
            'deleteUrl' => route('admin.applications.destroy', $application->id, absolute: false),
        ]);
    }

    /** CVs are on the private disk, so only a signed-in admin can fetch them. */
    public function cv(int $id): StreamedResponse
    {
        $application = JobApplication::query()->findOrFail($id);
        $path = $application->cvStoragePath();

        abort_unless(Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->download($path, $application->getAttribute('cv_original_name'));
    }

    public function destroy(int $id): RedirectResponse
    {
        $application = JobApplication::query()->findOrFail($id);
        $path = $application->cvStoragePath();

        try {
            DB::transaction(function () use ($application, $path): void {
                $application->delete();

                // If the CV can't be removed, roll back so record and file stay in step.
                $disk = Storage::disk('local');
                if ($disk->exists($path) && ! $disk->delete($path)) {
                    throw new \RuntimeException('Could not delete the CV file from storage.');
                }
            });
        } catch (\Throwable $e) {
            report($e);
            $this->toast('The application could not be deleted. Please try again.', 'error');

            return back();
        }

        $this->toast('Application deleted.');

        return to_route('admin.applications.index');
    }
}
