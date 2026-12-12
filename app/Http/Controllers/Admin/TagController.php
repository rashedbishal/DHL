<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Controller;
use App\Models\Config\Tag;
use App\Services\FieldLimits;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TagController extends Controller
{
    use ListsRecords;

    private const META = [
        'title' => 'Tags',
        'singular' => 'Tag',
        'description' => 'Labels used to describe and filter projects.',
        'route' => 'admin.tags',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $tags = Tag::query()
            ->withCount('projects')
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $tags, self::META, [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'description', 'label' => 'Description', 'type' => 'muted'],
            ['key' => 'projects_count', 'label' => 'Projects', 'type' => 'number'],
        ], fn (Tag $tag): array => [
            'name' => $tag->getAttribute('name'),
            'description' => $tag->getAttribute('description'),
            'projects_count' => $tag->getAttribute('projects_count'),
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(Tag::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $tag = Tag::create($this->validated($request, null));
        $this->toast('Tag added.');

        return to_route('admin.tags.edit', $tag->id);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $tag = Tag::query()->findOrFail($id);
        $tag->update($this->validated($request, $tag));
        $this->toast('Tag updated.');

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        Tag::query()->findOrFail($id)->delete();
        $this->toast('Tag deleted.');

        return $this->afterDelete('admin.tags');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Tag $tag): array
    {
        return $request->validate([
            'name' => ['required', 'string', FieldLimits::max('tag.name'), Rule::unique('tags', 'name')->ignore($tag?->id)],
            'description' => ['nullable', 'string', FieldLimits::max('tag.description')],
        ]);
    }

    private function form(?Tag $tag): Response
    {
        $name = (string) $tag?->getAttribute('name');

        return Inertia::render('admin/resource/form', [
            'resource' => $this->resourceMeta(self::META),
            'item' => $tag ? ['id' => $tag->id, 'title' => $name, 'view_url' => null, 'can_delete' => true] : null,
            'groups' => [[
                'title' => 'Tag',
                'fields' => [
                    ['type' => 'text', 'name' => 'name', 'label' => 'Name', 'required' => true, 'max' => FieldLimits::get('tag.name')],
                    ['type' => 'textarea', 'name' => 'description', 'label' => 'Description', 'max' => FieldLimits::get('tag.description')],
                ],
            ]],
            'values' => ['name' => $name, 'description' => (string) $tag?->getAttribute('description')],
        ]);
    }
}
