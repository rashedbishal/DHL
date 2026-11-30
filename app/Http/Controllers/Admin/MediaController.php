<?php

namespace App\Http\Controllers\Admin;

use App\Enums\MediaType;
use App\Exceptions\MediaInUseException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReplaceMediaRequest;
use App\Http\Requests\Admin\UploadMediaRequest;
use App\Models\Media;
use App\Models\MediaUsage;
use App\Services\MediaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MediaController extends Controller
{
    public function __construct(private MediaService $media) {}

    public function index(Request $request): Response
    {
        $paginator = $this->search($request, 36);

        return Inertia::render('admin/media/index', [
            'media' => $this->paginated($paginator),
            'folders' => Media::query()->whereNotNull('folder')->distinct()->orderBy('folder')->pluck('folder'),
            'query' => $request->only(['search', 'type', 'folder']),
            'limits' => config('media.max_kilobytes'),
        ]);
    }

    /**
     * JSON listing used by the media picker dialog.
     */
    public function browse(Request $request): JsonResponse
    {
        return response()->json($this->paginated($this->search($request, 24)));
    }

    public function store(UploadMediaRequest $request): JsonResponse|RedirectResponse
    {
        $media = $this->media->store($request->file('file'), $request->user(), $request->validated('folder'), $request->validated('alt'));

        if ($request->expectsJson()) {
            return response()->json(['data' => $this->present($media)], 201);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'File uploaded.']);

        return back();
    }

    public function update(Request $request, Media $media): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'alt' => ['nullable', 'string', 'max:255'],
            'title' => ['nullable', 'string', 'max:255'],
            'folder' => ['nullable', 'string', 'max:100', 'regex:/^[\pL\pN _-]+$/u'],
        ]);

        $media->update($validated);

        if ($request->expectsJson()) {
            return response()->json(['data' => $this->present($media)]);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'File details saved.']);

        return back();
    }

    public function replace(ReplaceMediaRequest $request, Media $media): RedirectResponse
    {
        $this->media->replace($media, $request->file('file'));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'File replaced everywhere it is used.']);

        return back();
    }

    public function destroy(Media $media): RedirectResponse
    {
        try {
            $this->media->delete($media);
        } catch (MediaInUseException $exception) {
            Inertia::flash('toast', ['type' => 'error', 'message' => $exception->getMessage()]);

            return back();
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'File deleted.']);

        return back();
    }

    /**
     * @return LengthAwarePaginator<int, Media>
     */
    private function search(Request $request, int $perPage): LengthAwarePaginator
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'type' => ['nullable', Rule::enum(MediaType::class)],
            'folder' => ['nullable', 'string', 'max:100'],
        ]);

        return Media::query()
            ->withCount('usages')
            ->when($request->string('search')->toString(), function ($query, string $search): void {
                $term = '%'.addcslashes($search, '%_\\').'%';
                $query->where(fn ($inner) => $inner->where('original_name', 'like', $term)->orWhere('alt', 'like', $term)->orWhere('title', 'like', $term));
            })
            ->when($request->query('type'), fn ($query, $type) => $query->where('type', $type))
            ->when($request->query('folder'), fn ($query, $folder) => $query->where('folder', $folder))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  LengthAwarePaginator<int, Media>  $paginator
     * @return array<string, mixed>
     */
    private function paginated(LengthAwarePaginator $paginator): array
    {
        return [
            'data' => collect($paginator->items())->map(fn (Media $media): array => $this->present($media))->all(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
            ],
            'links' => $paginator->linkCollection()->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function present(Media $media): array
    {
        return [
            ...$media->toPayload(),
            'alt' => $media->alt,
            'title' => $media->title,
            'folder' => $media->folder,
            'original_name' => $media->original_name,
            'size' => $media->size,
            'usages_count' => $media->usages_count ?? MediaUsage::query()->where('media_id', $media->id)->count(),
            'created_at' => $media->created_at?->format('j M Y'),
        ];
    }
}
