<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Config\DataGap;
use App\Models\Properties\Project;
use App\Services\FieldLimits;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Response;

class DataGapController extends Controller
{
    use ListsRecords, SavesContent;

    private const META = [
        'title' => 'To confirm',
        'singular' => 'Item',
        'description' => 'Details the client still has to confirm or supply, and what the website assumes until then. Visitors never see this list.',
        'route' => 'admin.data-gaps',
    ];

    private const TEXT = ['topic', 'assumption', 'needed', 'answer'];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);
        $status = $request->query('status');
        $project = $request->query('project');

        $gaps = DataGap::query()
            ->with('project:id,name')
            ->when($search !== '', fn ($query) => $query->where(fn ($query) => $query
                ->where('topic', 'like', "%{$search}%")
                ->orWhere('assumption', 'like', "%{$search}%")
                ->orWhere('needed', 'like', "%{$search}%")))
            ->when($status === 'open', fn ($query) => $query->whereNull('resolved_at'))
            ->when($status === 'confirmed', fn ($query) => $query->whereNotNull('resolved_at'))
            ->when($project === 'site', fn ($query) => $query->whereNull('project_id'))
            ->when(is_numeric($project), fn ($query) => $query->where('project_id', (int) $project))
            ->orderByRaw('resolved_at is not null')
            ->orderBy('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $gaps, self::META, [
            ['key' => 'topic', 'label' => 'Topic'],
            ['key' => 'project', 'label' => 'Project', 'type' => 'muted'],
            ['key' => 'assumption', 'label' => 'Assumed for now', 'type' => 'muted'],
            ['key' => 'needed', 'label' => 'Needed from client', 'type' => 'muted'],
            ['key' => 'status', 'label' => 'Status', 'type' => 'badge'],
        ], fn (DataGap $gap): array => [
            'topic' => $gap->topic,
            'project' => $gap->project?->getAttribute('name') ?? 'Whole website',
            'assumption' => $gap->assumption,
            'needed' => $gap->needed,
            'status' => $gap->resolved_at ? 'Confirmed' : 'Open',
        ], [
            ['name' => 'status', 'label' => 'Statuses', 'options' => [
                ['value' => 'open', 'label' => 'Open'],
                ['value' => 'confirmed', 'label' => 'Confirmed'],
            ]],
            ['name' => 'project', 'label' => 'Projects', 'options' => [
                ['value' => 'site', 'label' => 'Whole website'],
                ...collect($this->projects())->map(fn (string $name, int $id): array => ['value' => $id, 'label' => $name])->values()->all(),
            ]],
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(DataGap::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $values = $this->validated($request);
        $gap = new DataGap;

        return $this->attempt(fn () => $this->persist($values, $gap), 'Item added.')
            ? to_route('admin.data-gaps.edit', $gap->id)
            : back();
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $gap = DataGap::query()->findOrFail($id);
        $values = $this->validated($request);
        $this->attempt(fn () => $this->persist($values, $gap), 'Item saved.');

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        DataGap::query()->findOrFail($id)->delete();
        $this->toast('Item deleted.');

        return $this->afterDelete('admin.data-gaps');
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        return $request->validate([
            'topic' => ['required', 'string', FieldLimits::max('gap.topic')],
            'project_id' => ['nullable', 'integer', Rule::exists('projects', 'id')],
            'assumption' => ['nullable', 'string', FieldLimits::max('gap.text')],
            'needed' => ['required', 'string', FieldLimits::max('gap.text')],
            'answer' => ['nullable', 'string', FieldLimits::max('gap.text')],
            'confirmed' => ['nullable', 'boolean'],
        ]);
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function persist(array $values, DataGap $gap): void
    {
        $confirmed = (bool) ($values['confirmed'] ?? false);
        unset($values['confirmed']);

        $gap->fill(['project_id' => null, ...$values]);
        // The date of the first confirmation is kept when the item is edited later.
        $gap->resolved_at = $confirmed ? ($gap->resolved_at ?? now()) : null;
        $gap->save();
    }

    /**
     * @return array<int, string>
     */
    private function projects(): array
    {
        return Project::query()->orderBy('name')->pluck('name', 'id')->all();
    }

    private function form(?DataGap $gap): Response
    {
        $values = ['project_id' => $gap?->project_id, 'confirmed' => (bool) $gap?->resolved_at];

        foreach (self::TEXT as $key) {
            $values[$key] = (string) $gap?->getAttribute($key);
        }

        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Item', 'description' => self::META['description'], 'index' => route('admin.data-gaps.index', absolute: false)],
            $gap ? ['id' => $gap->id, 'title' => $gap->topic, 'can_delete' => true] : null,
            [
                ['title' => 'What is missing', 'fields' => [
                    Field::make('text', 'topic', 'Topic', 'gap.topic', true),
                    Field::select('project_id', 'Project', $this->projects()),
                    Field::make('textarea', 'assumption', 'What the website assumes for now', 'gap.text'),
                    Field::make('textarea', 'needed', 'What the client needs to confirm or send', 'gap.text', true),
                ]],
                ['title' => 'Client answer', 'fields' => [
                    Field::make('textarea', 'answer', 'Answer', 'gap.text'),
                    Field::make('boolean', 'confirmed', 'Confirmed by the client, and the website is up to date'),
                ]],
            ],
            $values,
            $gap ? null : route('admin.data-gaps.store', absolute: false),
        );
    }
}
