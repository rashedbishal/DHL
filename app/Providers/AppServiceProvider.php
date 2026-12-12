<?php

namespace App\Providers;

use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureRateLimiting();
        $this->configureServerSideRendering();
    }

    /**
     * SSR is only needed for the public website (SEO). The admin and auth areas
     * are client-rendered.
     */
    protected function configureServerSideRendering(): void
    {
        Inertia::disableSsr(fn (): bool => ! config('inertia.ssr.enabled') || request()->is(
            'admin', 'admin/*', 'settings', 'settings/*', 'login', 'logout', 'forgot-password',
            'reset-password/*', 'email/*', 'user/*',
        ));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(function (): Password {
            $rule = Password::min(12)->letters()->mixedCase()->numbers()->symbols();

            return app()->isProduction() ? $rule->uncompromised() : $rule;
        });
    }

    protected function configureRateLimiting(): void
    {
        RateLimiter::for('chat', fn (Request $request): array => [
            Limit::perMinute(10)->by('chat-minute|'.$request->ip()),
            Limit::perDay(200)->by('chat-day|'.$request->ip()),
        ]);

        RateLimiter::for('inquiries', fn (Request $request): array => [
            Limit::perMinute(3)->by('inquiry-minute|'.$request->ip()),
            Limit::perDay(30)->by('inquiry-day|'.$request->ip()),
        ]);
    }
}
