<?php

use App\Http\Controllers\Api\V1\LocationController;
use App\Http\Controllers\Api\V1\PropertyController;
use App\Http\Controllers\Api\V1\PropertyTypeController;
use Illuminate\Support\Facades\Route;

/*
| Read-only public API (v1). Exposes published listing data only; nothing here
| requires or accepts authentication, and no private data (enquiries, users,
| drafts) is reachable.
*/

Route::prefix('v1')->name('api.v1.')->middleware('throttle:api')->group(function () {
    Route::get('properties', [PropertyController::class, 'index'])->name('properties.index');
    Route::get('properties/{property:slug}', [PropertyController::class, 'show'])->name('properties.show');
    Route::get('locations', [LocationController::class, 'index'])->name('locations.index');
    Route::get('property-types', [PropertyTypeController::class, 'index'])->name('property-types.index');
});
