<?php

use App\Http\Controllers\Site\CareerController;
use App\Http\Controllers\Site\ChatbotController;
use App\Http\Controllers\Site\ContactController;
use App\Http\Controllers\Site\PageController;
use App\Http\Controllers\Site\ProjectController;
use App\Http\Controllers\Site\SitemapController;
use Illuminate\Support\Facades\Route;

require __DIR__.'/admin.php';
require __DIR__.'/settings.php';

Route::get('sitemap.xml', [SitemapController::class, 'sitemap'])->name('sitemap');
Route::get('robots.txt', [SitemapController::class, 'robots'])->name('robots');

Route::controller(PageController::class)->group(function () {
    Route::get('/', 'home')->name('home');
    Route::get('about', 'about')->name('about');
    Route::get('services', 'services')->name('services');
    Route::get('directors', 'directors')->name('directors');
    Route::get('directors/{id}', 'director')->whereNumber('id')->name('directors.show');
    Route::get('managing-director', 'managingDirector')->name('managing-director');
    Route::get('media', 'media')->name('media');
    Route::get('gallery', 'gallery')->name('gallery');
    Route::get('contact', 'contact')->name('contact');

    foreach (['privacy-policy', 'terms-of-service', 'refund-policy'] as $slug) {
        Route::get($slug, 'legal')->defaults('slug', $slug)->name($slug);
    }
});

Route::controller(ProjectController::class)->group(function () {
    Route::get('properties', 'index')->name('properties');
    Route::get('upcoming', 'index')->name('properties.upcoming');
    Route::get('ongoing', 'index')->name('properties.ongoing');
    Route::get('handover', 'index')->name('properties.handover');
});

Route::get('career', [CareerController::class, 'index'])->name('career');
Route::post('career', [CareerController::class, 'apply'])->name('career.apply');

Route::post('contact', [ContactController::class, 'store'])->middleware('throttle:inquiries')->name('contact.store');
Route::post('chatbot', ChatbotController::class)->middleware('throttle:chat')->name('chatbot');

// Projects live at the root, so this must stay after every other page.
Route::get('{project}', [ProjectController::class, 'show'])->name('projects.show');

Route::fallback(fn () => abort(404));
