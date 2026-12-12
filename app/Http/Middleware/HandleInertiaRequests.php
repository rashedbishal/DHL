<?php

namespace App\Http\Middleware;

use App\Models\Releases\Popup;
use App\Services\FieldLimits;
use App\Support\SiteData;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user()?->only(['id', 'name', 'email', 'email_verified_at', 'created_at', 'updated_at']),
            ],
            'site' => fn (): array => app(SiteData::class)->get(),
            'popup' => fn (): ?array => $this->popup(),
            'chat' => [
                'enabled' => filled(config('services.groq.key')),
                'max' => FieldLimits::get('chat.message'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return array{image: string, link: string|null}|null
     */
    private function popup(): ?array
    {
        $popup = Popup::query()->find(1);

        return $popup?->getAttribute('isEnabled') && $popup->getRawOriginal('imagePath')
            ? ['image' => $popup->getAttribute('imagePath'), 'link' => $popup->getAttribute('link')]
            : null;
    }
}
