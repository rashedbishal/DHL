<?php

use App\Http\Controllers\Admin\CareerSettingsController;
use App\Http\Controllers\Admin\CarouselController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\DataGapController;
use App\Http\Controllers\Admin\DirectorController;
use App\Http\Controllers\Admin\EnquiryController;
use App\Http\Controllers\Admin\FacilityController;
use App\Http\Controllers\Admin\FloorPlanController;
use App\Http\Controllers\Admin\GalleryController;
use App\Http\Controllers\Admin\JobApplicationController;
use App\Http\Controllers\Admin\JobPostController;
use App\Http\Controllers\Admin\LegalPageController;
use App\Http\Controllers\Admin\MediaCoverageController;
use App\Http\Controllers\Admin\PageContentController;
use App\Http\Controllers\Admin\PopupController;
use App\Http\Controllers\Admin\ProjectController;
use App\Http\Controllers\Admin\ServicesPageController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\TagController;
use App\Http\Controllers\Admin\TestimonialController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->prefix('admin')->group(function () {
    Route::get('/', DashboardController::class)->name('dashboard');

    Route::name('admin.')->group(function () {
        $resources = [
            'projects' => ProjectController::class,
            'facilities' => FacilityController::class,
            'tags' => TagController::class,
            'media-coverage' => MediaCoverageController::class,
            'testimonials' => TestimonialController::class,
            'directors' => DirectorController::class,
            'jobs' => JobPostController::class,
            'data-gaps' => DataGapController::class,
        ];

        foreach ($resources as $uri => $controller) {
            Route::resource($uri, $controller)->except('show')->parameters([$uri => 'id'])->whereNumber('id');
        }

        Route::delete('projects/{id}/images/{image}', [ProjectController::class, 'destroyImage'])
            ->whereNumber(['id', 'image'])->name('projects.images.destroy');
        Route::resource('projects.plans', FloorPlanController::class)->except(['index', 'show'])
            ->whereNumber(['project', 'plan']);
        Route::post('jobs/{id}/toggle', [JobPostController::class, 'toggle'])->whereNumber('id')->name('jobs.toggle');

        // Fixed sets of records: edited, never added or removed.
        foreach (['carousel' => CarouselController::class, 'legal-pages' => LegalPageController::class] as $uri => $controller) {
            Route::resource($uri, $controller)->only(['index', 'edit', 'update'])->parameters([$uri => 'id'])->whereNumber('id');
        }

        Route::resource('gallery', GalleryController::class)->only(['index', 'create', 'store']);
        Route::delete('gallery/{id}', [GalleryController::class, 'destroy'])
            ->where('id', '(image|video)-[0-9]+')->name('gallery.destroy');

        Route::resource('applications', JobApplicationController::class)->only(['index', 'show', 'destroy'])
            ->parameters(['applications' => 'id'])->whereNumber('id');
        Route::get('applications/{id}/cv', [JobApplicationController::class, 'cv'])->whereNumber('id')->name('applications.cv');

        Route::get('enquiries', [EnquiryController::class, 'index'])->name('enquiries.index');
        Route::get('enquiries/export', [EnquiryController::class, 'export'])->name('enquiries.export');
        Route::get('enquiries/{id}', [EnquiryController::class, 'show'])->whereNumber('id')->name('enquiries.show');

        // Single screens.
        $singles = [
            'popup' => PopupController::class,
            'career-settings' => CareerSettingsController::class,
            'services-page' => ServicesPageController::class,
        ];

        foreach ($singles as $uri => $controller) {
            Route::get($uri, [$controller, 'edit'])->name("{$uri}.edit");
            Route::put($uri, [$controller, 'update'])->name("{$uri}.update");
        }

        Route::get('directors-page', [DirectorController::class, 'editPage'])->name('directors-page.edit');
        Route::put('directors-page', [DirectorController::class, 'updatePage'])->name('directors-page.update');

        $keys = 'home_about|about_page|company_stats|seo';
        Route::get('page-content/{key}', [PageContentController::class, 'edit'])->where('key', $keys)->name('page-content.edit');
        Route::put('page-content/{key}', [PageContentController::class, 'update'])->where('key', $keys)->name('page-content.update');

        Route::get('settings', [SettingsController::class, 'edit'])->name('settings.edit');
        Route::put('settings', [SettingsController::class, 'update'])->name('settings.update');
        Route::put('settings/credentials', [SettingsController::class, 'updateCredentials'])
            ->middleware('throttle:6,1')->name('settings.credentials');
    });
});
