<?php

namespace App\Support;

use Illuminate\Support\Facades\Route;

/**
 * Projects live at the site root (/{name}), so a name that matches the first
 * part of any other address would be unreachable. The list is read from the
 * registered routes, so it stays current as pages are added.
 */
class ReservedSlugs
{
    public static function has(string $slug): bool
    {
        // Folders served straight from public/.
        $reserved = ['storage', 'build'];

        foreach (Route::getRoutes()->getRoutes() as $route) {
            $first = explode('/', $route->uri())[0];

            if ($first !== '' && ! str_starts_with($first, '{')) {
                $reserved[] = $first;
            }
        }

        return in_array($slug, $reserved, true);
    }
}
