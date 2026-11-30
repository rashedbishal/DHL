<?php

use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Admin\AmenityController;
use App\Http\Controllers\Admin\BlogCategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FaqController;
use App\Http\Controllers\Admin\GalleryController;
use App\Http\Controllers\Admin\InquiryController;
use App\Http\Controllers\Admin\LocationController;
use App\Http\Controllers\Admin\MediaController;
use App\Http\Controllers\Admin\MenuController;
use App\Http\Controllers\Admin\PageController;
use App\Http\Controllers\Admin\PostController;
use App\Http\Controllers\Admin\ProjectController;
use App\Http\Controllers\Admin\PropertyController;
use App\Http\Controllers\Admin\PropertyTypeController;
use App\Http\Controllers\Admin\RedirectController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\SocialLinkController;
use App\Http\Controllers\Admin\TeamMemberController;
use App\Http\Controllers\Admin\TestimonialController;
use App\Http\Controllers\Admin\VideoController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->prefix('admin')->group(function () {
    Route::get('/', DashboardController::class)->name('dashboard');

    Route::name('admin.')->group(function () {
        $resources = [
            'properties' => PropertyController::class,
            'projects' => ProjectController::class,
            'property-types' => PropertyTypeController::class,
            'locations' => LocationController::class,
            'amenities' => AmenityController::class,
            'pages' => PageController::class,
            'services' => ServiceController::class,
            'testimonials' => TestimonialController::class,
            'team-members' => TeamMemberController::class,
            'galleries' => GalleryController::class,
            'videos' => VideoController::class,
            'faqs' => FaqController::class,
            'posts' => PostController::class,
            'blog-categories' => BlogCategoryController::class,
            'social-links' => SocialLinkController::class,
            'redirects' => RedirectController::class,
        ];

        foreach ($resources as $uri => $controller) {
            Route::resource($uri, $controller)->except('show')->parameters([$uri => 'id'])->whereNumber('id');
        }

        Route::get('media', [MediaController::class, 'index'])->name('media.index');
        Route::get('media/browse', [MediaController::class, 'browse'])->name('media.browse');
        Route::post('media', [MediaController::class, 'store'])->middleware('throttle:uploads')->name('media.store');
        Route::patch('media/{media}', [MediaController::class, 'update'])->name('media.update');
        Route::post('media/{media}/replace', [MediaController::class, 'replace'])->middleware('throttle:uploads')->name('media.replace');
        Route::delete('media/{media}', [MediaController::class, 'destroy'])->name('media.destroy');

        Route::get('inquiries', [InquiryController::class, 'index'])->name('inquiries.index');
        Route::get('inquiries/{inquiry}', [InquiryController::class, 'show'])->name('inquiries.show');
        Route::delete('inquiries/{inquiry}', [InquiryController::class, 'destroy'])->name('inquiries.destroy');

        Route::get('menus', [MenuController::class, 'index'])->name('menus.index');
        Route::get('menus/{location}/edit', [MenuController::class, 'edit'])->name('menus.edit');
        Route::put('menus/{location}', [MenuController::class, 'update'])->name('menus.update');

        Route::get('settings/{group?}', [SettingsController::class, 'edit'])->name('settings.edit');
        Route::put('settings/{group}', [SettingsController::class, 'update'])->name('settings.update');

        Route::middleware('can:manage-admins')->group(function () {
            Route::resource('admins', AdminUserController::class)->except('show')->parameters(['admins' => 'id'])->whereNumber('id');
        });
    });
});
