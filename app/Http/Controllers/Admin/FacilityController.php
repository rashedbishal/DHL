<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Controller;
use App\Models\Config\Facility;
use App\Services\FieldLimits;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FacilityController extends Controller
{
    use ListsRecords;

    private const META = [
        'title' => 'Facilities',
        'singular' => 'Facility',
        'description' => 'Amenities that can be ticked on a project.',
        'route' => 'admin.facilities',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $facilities = Facility::query()
            ->withCount('projects')
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $facilities, self::META, [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'projects_count', 'label' => 'Projects', 'type' => 'number'],
        ], fn (Facility $facility): array => [
            'name' => $facility->name,
            'projects_count' => $facility->getAttribute('projects_count'),
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(Facility::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $facility = Facility::create($this->validated($request));
        $this->toast('Facility added.');

        return to_route('admin.facilities.edit', $facility->id);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        Facility::query()->findOrFail($id)->update($this->validated($request));
        $this->toast('Facility updated.');

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        Facility::query()->findOrFail($id)->delete();
        $this->toast('Facility deleted.');

        return $this->afterDelete('admin.facilities');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', FieldLimits::max('facility.name')],
        ]);
    }

    private function form(?Facility $facility): Response
    {
        return Inertia::render('admin/resource/form', [
            'resource' => $this->resourceMeta(self::META),
            'item' => $facility ? ['id' => $facility->id, 'title' => $facility->name, 'view_url' => null, 'can_delete' => true] : null,
            'groups' => [[
                'title' => 'Facility',
                'fields' => [
                    ['type' => 'text', 'name' => 'name', 'label' => 'Name', 'required' => true, 'max' => FieldLimits::get('facility.name')],
                ],
            ]],
            'values' => ['name' => $facility->name ?? ''],
        ]);
    }
}
