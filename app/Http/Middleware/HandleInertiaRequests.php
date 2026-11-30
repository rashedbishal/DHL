<?php

namespace App\Http\Middleware;

use App\Models\Inquiry;
use App\Support\SiteData;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $isAdminArea = $request->user() !== null && ($request->is('admin', 'admin/*') || $request->is('settings', 'settings/*'));

        return [
            ...parent::share($request),
            'name' => fn (): string => (string) app(SiteData::class)->get()['name'],
            'auth' => [
                'user' => $request->user()?->only(['id', 'name', 'email', 'email_verified_at', 'is_mother_admin', 'created_at', 'updated_at']),
            ],
            'site' => fn (): array => app(SiteData::class)->get(),
            'admin' => $isAdminArea ? fn (): array => [
                'unread_inquiries' => Inquiry::query()->whereNull('read_at')->count(),
            ] : null,
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
