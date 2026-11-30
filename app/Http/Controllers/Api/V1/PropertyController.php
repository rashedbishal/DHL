<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ListingType;
use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyCardResource;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Services\PropertySearch;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class PropertyController extends Controller
{
    public function index(Request $request, PropertySearch $search): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'listing' => ['nullable', Rule::enum(ListingType::class)],
            'type' => ['nullable', 'string', 'max:190', 'alpha_dash'],
            'location' => ['nullable', 'string', 'max:190', 'alpha_dash'],
            'min_price' => ['nullable', 'numeric', 'min:0'],
            'max_price' => ['nullable', 'numeric', 'min:0'],
            'beds' => ['nullable', 'integer', 'between:1,20'],
            'baths' => ['nullable', 'integer', 'between:1,20'],
            'sort' => ['nullable', Rule::in(array_keys(PropertySearch::SORTS))],
            'per_page' => ['nullable', 'integer', 'between:1,50'],
        ]);

        return PropertyCardResource::collection($search->paginate($filters, (int) ($filters['per_page'] ?? 12)));
    }

    public function show(Property $property): PropertyResource
    {
        abort_unless($property->is_published, 404);

        $property->load(['thumbnail', 'images', 'video', 'floorPlans.media', 'specifications', 'amenities', 'propertyType', 'location.parent.parent', 'project']);

        return new PropertyResource($property);
    }
}
