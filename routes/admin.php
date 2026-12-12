<?php

use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FacilityController;
use App\Http\Controllers\Admin\ProjectController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\TagController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->prefix('admin')->group(function () {
    Route::get('/', DashboardController::class)->name('dashboard');

    Route::name('admin.')->group(function () {
        $resources = [
            'projects' => ProjectController::class,
            'facilities' => FacilityController::class,
            'tags' => TagController::class,
        ];

        foreach ($resources as $uri => $controller) {
            Route::resource($uri, $controller)->except('show')->parameters([$uri => 'id'])->whereNumber('id');
        }

        Route::delete('projects/{id}/images/{image}', [ProjectController::class, 'destroyImage'])
            ->whereNumber(['id', 'image'])->name('projects.images.destroy');

        Route::get('settings', [SettingsController::class, 'edit'])->name('settings.edit');
        Route::put('settings', [SettingsController::class, 'update'])->name('settings.update');
        Route::put('settings/credentials', [SettingsController::class, 'updateCredentials'])
            ->middleware('throttle:6,1')->name('settings.credentials');
    });
});
