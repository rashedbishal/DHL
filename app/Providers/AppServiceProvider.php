<?php

namespace App\Providers;

use App\Cms\SectionRegistry;
use App\Models\BlogCategory;
use App\Models\Gallery;
use App\Models\Location;
use App\Models\Media;
use App\Models\Menu;
use App\Models\MenuItem;
use App\Models\Page;
use App\Models\PageSection;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\SeoMeta;
use App\Models\Service;
use App\Models\Setting;
use App\Models\SocialLink;
use App\Models\TeamMember;
use App\Models\Testimonial;
use App\Models\User;
use App\Models\Video;
use App\Support\Settings\SettingsRepository;
use App\Support\SiteData;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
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
        $this->app->singleton(SectionRegistry::class);
        $this->app->scoped(SettingsRepository::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureModels();
        $this->configureAuthorization();
        $this->configureRateLimiting();
        $this->configureCacheInvalidation();
        $this->configureServerSideRendering();
    }

    /**
     * SSR is only needed for the public website (SEO). The admin and auth areas
     * are client-rendered, which keeps the SSR server's load low and allows their
     * layouts to be code-split away from public pages.
     */
    protected function configureServerSideRendering(): void
    {
        Inertia::disableSsr(fn (): bool => ! config('inertia.ssr.enabled') || request()->is(
            'admin', 'admin/*', 'settings', 'settings/*', 'login', 'logout', 'forgot-password',
            'reset-password/*', 'email/*', 'user/*', 'two-factor-challenge',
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

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }

    /**
     * Strict model behaviour and stable polymorphic type names.
     */
    protected function configureModels(): void
    {
        Model::preventLazyLoading(! app()->isProduction());

        Relation::enforceMorphMap([
            'user' => User::class,
            'media' => Media::class,
            'setting' => Setting::class,
            'seo_meta' => SeoMeta::class,
            'property' => Property::class,
            'property_type' => PropertyType::class,
            'location' => Location::class,
            'project' => Project::class,
            'service' => Service::class,
            'testimonial' => Testimonial::class,
            'team_member' => TeamMember::class,
            'gallery' => Gallery::class,
            'video' => Video::class,
            'post' => Post::class,
            'blog_category' => BlogCategory::class,
            'page' => Page::class,
            'page_section' => PageSection::class,
        ]);
    }

    /**
     * Only the Mother Admin may manage administrator accounts.
     */
    protected function configureAuthorization(): void
    {
        Gate::define('manage-admins', fn (User $user): bool => $user->is_mother_admin);
    }

    protected function configureRateLimiting(): void
    {
        RateLimiter::for('inquiries', fn (Request $request): array => [
            Limit::perMinute(3)->by('inquiry-minute|'.$request->ip()),
            Limit::perDay(30)->by('inquiry-day|'.$request->ip()),
        ]);

        RateLimiter::for('api', fn (Request $request): Limit => Limit::perMinute(60)->by('api|'.$request->ip()));

        RateLimiter::for('uploads', fn (Request $request): Limit => Limit::perMinute(60)->by('upload|'.$request->user()?->id));
    }

    /**
     * Flush cached site-wide data whenever its source content changes.
     */
    protected function configureCacheInvalidation(): void
    {
        foreach ([Setting::class, Menu::class, MenuItem::class, SocialLink::class, Media::class] as $model) {
            $model::saved(fn () => SiteData::flush());
            $model::deleted(fn () => SiteData::flush());
        }
    }
}
