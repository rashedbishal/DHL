<?php

namespace App\Services;

use App\Models\Location;
use App\Models\Property;
use App\Models\PropertyType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Filtering, sorting and pagination of published property listings.
 */
class PropertySearch
{
    /**
     * Sort options exposed to visitors (key => label).
     *
     * @var array<string, string>
     */
    public const SORTS = [
        'latest' => 'Newest',
        'price_asc' => 'Price: low to high',
        'price_desc' => 'Price: high to low',
        'area_desc' => 'Largest',
    ];

    /**
     * Eager loads needed by property cards.
     *
     * @var array<int, string>
     */
    public const CARD_RELATIONS = ['thumbnail', 'location.parent', 'propertyType'];

    /**
     * @param  array<string, mixed>  $filters  validated filters
     * @return LengthAwarePaginator<int, Property>
     */
    public function paginate(array $filters, int $perPage): LengthAwarePaginator
    {
        return $this->query($filters)
            ->with(self::CARD_RELATIONS)
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<Property>
     */
    public function query(array $filters): Builder
    {
        $query = Property::query()->published();

        if (! empty($filters['q'])) {
            $term = '%'.addcslashes((string) $filters['q'], '%_\\').'%';
            $query->where(fn (Builder $inner) => $inner
                ->where('title', 'like', $term)
                ->orWhere('address', 'like', $term)
                ->orWhere('reference_code', 'like', $term));
        }

        if (! empty($filters['listing'])) {
            $query->where('listing_type', $filters['listing']);
        }

        if (! empty($filters['type'])) {
            $typeId = PropertyType::query()->where('slug', $filters['type'])->value('id');
            $query->where('property_type_id', $typeId ?? 0);
        }

        if (! empty($filters['location'])) {
            $location = Location::query()->where('slug', $filters['location'])->first();
            $query->whereIn('location_id', $location?->descendantIdsAndSelf() ?? [0]);
        }

        if (isset($filters['min_price'])) {
            $query->where('price', '>=', $filters['min_price']);
        }

        if (isset($filters['max_price'])) {
            $query->where('price', '<=', $filters['max_price']);
        }

        if (! empty($filters['beds'])) {
            $query->where('bedrooms', '>=', (int) $filters['beds']);
        }

        if (! empty($filters['baths'])) {
            $query->where('bathrooms', '>=', (int) $filters['baths']);
        }

        match ($filters['sort'] ?? 'latest') {
            'price_asc' => $query->orderByRaw('price IS NULL')->orderBy('price'),
            'price_desc' => $query->orderByRaw('price IS NULL')->orderByDesc('price'),
            'area_desc' => $query->orderByRaw('area IS NULL')->orderByDesc('area'),
            default => $query->orderByDesc('is_featured')->orderByDesc('published_at'),
        };

        return $query->orderByDesc('id');
    }
}
