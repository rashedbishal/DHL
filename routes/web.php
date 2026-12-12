<?php

use App\Http\Controllers\Site\ContactController;
use App\Http\Controllers\Site\PageController;
use Illuminate\Support\Facades\Route;

require __DIR__.'/admin.php';
require __DIR__.'/settings.php';

Route::get('/', [PageController::class, 'home'])->name('home');

Route::post('contact', [ContactController::class, 'store'])->middleware('throttle:inquiries')->name('contact.store');

Route::fallback(fn () => abort(404));
