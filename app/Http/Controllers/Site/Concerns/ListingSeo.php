<?php

namespace App\Http\Controllers\Site\Concerns;

use App\Services\Seo\SeoBuilder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;

trait ListingSeo
{
    /**
     * Pagination-aware canonical + robots handling for listing pages.
     *
     * Page N of an unfiltered listing is indexable with a self-referencing canonical;
     * filtered/sorted variations are `noindex,follow` and canonicalise to the clean URL
     * so search engines do not index near-duplicate result pages.
     *
     * @param  LengthAwarePaginator<int, mixed>  $paginator
     */
    protected function applyListingSeo(SeoBuilder $seo, Request $request, LengthAwarePaginator $paginator, string $path, string $title): SeoBuilder
    {
        $page = $paginator->currentPage();
        $hasFilters = collect($request->query())->except(['page'])->filter(fn (mixed $value): bool => $value !== null && $value !== '')->isNotEmpty();

        if ($page > max(1, $paginator->lastPage())) {
            abort(404);
        }

        if ($page > 1) {
            $seo->title($title.' — Page '.$page);
        }

        if ($hasFilters) {
            return $seo->canonical(url($path))->noindex();
        }

        return $seo->canonical(url($path).($page > 1 ? '?page='.$page : ''));
    }
}
