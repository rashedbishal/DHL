<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Http\Controllers\Controller;
use App\Models\Menu;
use App\Models\MenuItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Header and footer navigation menus (two levels deep).
 */
class MenuController extends Controller
{
    /**
     * @return array<string, mixed>
     */
    private function resource(): array
    {
        return [
            'title' => 'Navigation',
            'singular' => 'Menu',
            'description' => 'Links shown in the header and footer. Use site paths such as /properties or full URLs.',
            'capabilities' => ['create' => false, 'delete' => false, 'row_link' => 'edit'],
            'routes' => ['index' => route('admin.menus.index', absolute: false), 'create' => null, 'base' => route('admin.menus.index', absolute: false)],
        ];
    }

    /**
     * @return array<int, Field>
     */
    private function linkFields(): array
    {
        return [
            Field::text('label', 'Label')->required()->max(80),
            Field::url('url', 'Link')->required()->placeholder('/properties'),
            Field::boolean('new_tab', 'Open in new tab'),
        ];
    }

    /**
     * @return array<int, Field>
     */
    private function fields(): array
    {
        return [
            Field::repeater('items', 'Links', [
                ...$this->linkFields(),
                Field::repeater('children', 'Dropdown links', $this->linkFields())->maxItems(12),
            ])->maxItems(15),
        ];
    }

    public function index(): Response
    {
        $counts = Menu::query()->withCount('items')->get()->pluck('items_count', 'location');

        return Inertia::render('admin/resource/index', [
            'resource' => $this->resource(),
            'columns' => [['key' => 'name', 'label' => 'Menu'], ['key' => 'items', 'label' => 'Links', 'type' => 'number']],
            'filters' => [],
            'query' => [],
            'rows' => [
                'data' => collect(Menu::LOCATIONS)->map(fn (string $name, string $location): array => [
                    'id' => $location,
                    'view_url' => null,
                    'can_delete' => false,
                    'name' => $name,
                    'items' => $counts[$location] ?? 0,
                ])->values()->all(),
                'meta' => null,
                'links' => [],
            ],
        ]);
    }

    public function edit(string $location): Response
    {
        abort_unless(array_key_exists($location, Menu::LOCATIONS), 404);

        $menu = Menu::query()->with('items')->firstOrNew(['location' => $location]);
        $items = $menu->items ?? collect();

        $map = fn (MenuItem $item): array => ['label' => $item->label, 'url' => $item->url, 'new_tab' => $item->open_in_new_tab];

        return Inertia::render('admin/resource/form', [
            'resource' => $this->resource(),
            'item' => ['id' => $location, 'title' => Menu::LOCATIONS[$location], 'view_url' => null, 'can_delete' => false],
            'groups' => [['title' => Menu::LOCATIONS[$location], 'fields' => $this->fields()]],
            'values' => [
                'items' => $items->whereNull('parent_id')->values()->map(fn (MenuItem $item): array => [
                    ...$map($item),
                    'children' => $items->where('parent_id', $item->id)->values()->map($map)->all(),
                ])->all(),
            ],
            'seo' => null,
            'seoFields' => null,
            'sources' => [],
            'media' => [],
        ]);
    }

    public function update(Request $request, string $location): RedirectResponse
    {
        abort_unless(array_key_exists($location, Menu::LOCATIONS), 404);

        $fields = $this->fields();
        $validated = $request->validate(
            collect($fields)->flatMap(fn (Field $field): array => $field->rules(''))->all(),
            [],
            collect($fields)->flatMap(fn (Field $field): array => $field->attributes(''))->all(),
        );
        $items = $fields[0]->sanitize($validated['items'] ?? []);

        DB::transaction(function () use ($location, $items): void {
            $menu = Menu::query()->firstOrCreate(['location' => $location], ['name' => Menu::LOCATIONS[$location]]);
            $menu->items()->delete();

            foreach ($items as $index => $item) {
                $parent = $menu->items()->create([
                    'label' => $item['label'],
                    'url' => $item['url'],
                    'open_in_new_tab' => $item['new_tab'],
                    'sort_order' => $index,
                ]);

                foreach ($item['children'] as $childIndex => $child) {
                    $menu->items()->create([
                        'parent_id' => $parent->id,
                        'label' => $child['label'],
                        'url' => $child['url'],
                        'open_in_new_tab' => $child['new_tab'],
                        'sort_order' => $childIndex,
                    ]);
                }
            }

            $menu->touch();
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Menu saved.']);

        return back();
    }
}
