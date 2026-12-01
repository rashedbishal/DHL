<?php

namespace App\Support;

use App\Services\Seo\SeoBuilder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Renders branded error pages (404, 403, 419, 429, 500, 503) without leaking
 * exception details. Debug mode keeps Laravel's detailed 500 page for developers.
 */
class ErrorPage
{
    private const STATUSES = [403, 404, 419, 429, 500, 503];

    public static function render(Response $response, Request $request): Response
    {
        $status = $response->getStatusCode();

        if (! in_array($status, self::STATUSES, true)
            || $request->expectsJson()
            || $request->is('api/*')
            || ($status >= 500 && config('app.debug'))) {
            return $response;
        }

        if ($status === 419) {
            return back()->with('status', 'Your session expired. Please try again.');
        }

        try {
            return Inertia::render('public/error', [
                'status' => $status,
                'site' => app(SiteData::class)->get(),
                'seo' => SeoBuilder::make(self::title($status))->noindex()->canonical(null)->toArray(),
            ])->toResponse($request)->setStatusCode($status);
        } catch (\Throwable) {
            return $response;
        }
    }

    private static function title(int $status): string
    {
        return match ($status) {
            403 => 'Access denied',
            404 => 'Page not found',
            429 => 'Too many requests',
            503 => 'Back soon',
            default => 'Something went wrong',
        };
    }
}
