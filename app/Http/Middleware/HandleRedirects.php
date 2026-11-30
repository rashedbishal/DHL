<?php

namespace App\Http\Middleware;

use App\Models\Redirect;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Serves CMS-managed redirects for URLs that would otherwise return 404.
 */
class HandleRedirects
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($response->getStatusCode() !== 404 || ! $request->isMethod('GET')) {
            return $response;
        }

        $redirect = Redirect::query()->where('from_path', '/'.ltrim($request->path(), '/'))->first();

        if ($redirect === null) {
            return $response;
        }

        $redirect->increment('hits');

        $target = str_starts_with($redirect->to_path, '/') ? url($redirect->to_path) : $redirect->to_path;
        $query = $request->getQueryString();

        return redirect()->to($target.($query && ! str_contains($target, '?') ? '?'.$query : ''), $redirect->status_code);
    }
}
