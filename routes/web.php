<?php

use App\Http\Controllers\Site\BlogController;
use App\Http\Controllers\Site\InquiryController;
use App\Http\Controllers\Site\LocationController;
use App\Http\Controllers\Site\PageController;
use App\Http\Controllers\Site\ProjectController;
use App\Http\Controllers\Site\PropertyController;
use App\Http\Controllers\Site\ServiceController;
use App\Http\Controllers\Site\SitemapController;
use Illuminate\Support\Facades\Route;

require __DIR__.'/admin.php';
require __DIR__.'/settings.php';

Route::get('sitemap.xml', [SitemapController::class, 'sitemap'])->name('sitemap');
Route::get('robots.txt', [SitemapController::class, 'robots'])->name('robots');

Route::get('/', [PageController::class, 'home'])->name('home');

Route::get('properties', [PropertyController::class, 'index'])->name('properties.index');
Route::get('properties/type/{slug}', [PropertyController::class, 'type'])->name('properties.type');
Route::get('properties/{property:slug}', [PropertyController::class, 'show'])->name('properties.show');
Route::get('buy', [PropertyController::class, 'buy'])->name('properties.buy');
Route::get('rent', [PropertyController::class, 'rent'])->name('properties.rent');

Route::get('locations', [LocationController::class, 'index'])->name('locations.index');
Route::get('locations/{location:slug}', [LocationController::class, 'show'])->name('locations.show');

Route::get('projects', [ProjectController::class, 'index'])->name('projects.index');
Route::get('projects/{project:slug}', [ProjectController::class, 'show'])->name('projects.show');

Route::get('services', [ServiceController::class, 'index'])->name('services.index');
Route::get('services/{service:slug}', [ServiceController::class, 'show'])->name('services.show');

Route::get('blog', [BlogController::class, 'index'])->name('blog.index');
Route::get('blog/category/{category:slug}', [BlogController::class, 'category'])->name('blog.category');
Route::get('blog/{post:slug}', [BlogController::class, 'show'])->name('blog.show');

Route::post('inquiries', [InquiryController::class, 'store'])->middleware('throttle:inquiries')->name('inquiries.store');

Route::get('{slug}', [PageController::class, 'show'])->where('slug', '[a-z0-9]+(?:-[a-z0-9]+)*')->name('pages.show');

Route::fallback(fn () => abort(404));
