<?php

namespace App\Http\Controllers\Admin\Concerns;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Shared behaviour of the admin list screens (admin/resource/index).
 */
trait ListsRecords
{
    private const PER_PAGE = 10;

    private function search(Request $request): string
    {
        return trim((string) $request->query('search', ''));
    }

    /**
     * @template TModel of Model
     *
     * @param  LengthAwarePaginator<int, TModel>  $paginator
     * @param  array{title: string, singular: string, description: string, route: string}  $meta
     * @param  array<int, array{key: string, label: string, type?: string}>  $columns
     * @param  callable(TModel): array<string, mixed>  $row
     * @param  array<int, array<string, mixed>>  $filters
     * @param  array{create?: bool, delete?: bool, row_link?: 'edit'|'show'}  $capabilities
     * @param  array<string, mixed>  $extra  further page props
     */
    private function listing(Request $request, LengthAwarePaginator $paginator, array $meta, array $columns, callable $row, array $filters = [], array $capabilities = [], array $extra = []): Response|RedirectResponse
    {
        // A page past the end (e.g. after deleting its last row) goes to the last page with rows.
        if ($paginator->isEmpty() && $paginator->currentPage() > 1 && $paginator->total() > 0) {
            return redirect()->to($paginator->url($paginator->lastPage()));
        }

        return Inertia::render('admin/resource/index', [
            'resource' => $this->resourceMeta($meta, $capabilities),
            ...$extra,
            'columns' => $columns,
            'filters' => $filters,
            'query' => $request->only(['search', ...array_column($filters, 'name')]),
            'rows' => [
                'data' => collect($paginator->items())->map(fn (Model $model): array => [
                    'id' => $model->getKey(),
                    'view_url' => null,
                    'can_delete' => true,
                    ...$row($model),
                ])->all(),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'total' => $paginator->total(),
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                ],
                'links' => $paginator->linkCollection()->all(),
            ],
        ]);
    }

    /**
     * @param  array{title: string, singular: string, description: string, route: string}  $meta
     * @param  array{create?: bool, delete?: bool, row_link?: 'edit'|'show'}  $capabilities
     * @return array<string, mixed>
     */
    private function resourceMeta(array $meta, array $capabilities = []): array
    {
        $capabilities = [...['create' => true, 'delete' => true, 'row_link' => 'edit'], ...$capabilities];
        $index = route($meta['route'].'.index', absolute: false);

        return [
            'title' => $meta['title'],
            'singular' => $meta['singular'],
            'description' => $meta['description'],
            'capabilities' => $capabilities,
            'routes' => [
                'index' => $index,
                'create' => $capabilities['create'] ? route($meta['route'].'.create', absolute: false) : null,
                'base' => $index,
            ],
        ];
    }

    /**
     * Back to the list the delete came from (search and page kept), or to the
     * list when it came from the deleted record's own edit screen.
     */
    private function afterDelete(string $route): RedirectResponse
    {
        return str_ends_with((string) parse_url(url()->previous(), PHP_URL_PATH), '/edit')
            ? to_route($route.'.index')
            : back();
    }

    private function toast(string $message, string $type = 'success'): void
    {
        Inertia::flash('toast', ['type' => $type, 'message' => $message]);
    }
}
