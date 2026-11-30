<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Location;
use Illuminate\Http\JsonResponse;

class LocationController extends Controller
{
    public function index(): JsonResponse
    {
        $counts = Location::publishedPropertyCounts();

        return response()->json([
            'data' => Location::query()->orderBy('name')->get(['id', 'parent_id', 'type', 'name', 'slug'])
                ->map(fn (Location $location): array => [
                    'id' => $location->id,
                    'parent_id' => $location->parent_id,
                    'type' => $location->type->value,
                    'name' => $location->name,
                    'slug' => $location->slug,
                    'url' => url()->to((string) $location->publicPath()),
                    'properties_count' => $counts[$location->id] ?? 0,
                ]),
        ]);
    }
}
