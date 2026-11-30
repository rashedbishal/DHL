<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\PropertyType;
use Illuminate\Http\JsonResponse;

class PropertyTypeController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => PropertyType::query()
                ->withCount(['properties' => fn ($query) => $query->where('is_published', true)])
                ->orderBy('sort_order')->orderBy('name')
                ->get()
                ->map(fn (PropertyType $type): array => [
                    'id' => $type->id,
                    'name' => $type->name,
                    'slug' => $type->slug,
                    'url' => url()->to((string) $type->publicPath()),
                    'properties_count' => $type->properties_count,
                ]),
        ]);
    }
}
