<?php

namespace App\Http\Resources;

use App\Models\Property;
use App\Support\Format;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Property
 */
class PropertyCardResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'url' => $this->publicPath(),
            'listing_type' => ['value' => $this->listing_type->value, 'label' => $this->listing_type->label()],
            'status' => ['value' => $this->status->value, 'label' => $this->status->label()],
            'price' => $this->price !== null ? (float) $this->price : null,
            'currency' => $this->currency,
            'price_formatted' => Format::price($this->price, $this->currency, $this->price_period),
            'bedrooms' => $this->bedrooms,
            'bathrooms' => $this->bathrooms,
            'area' => Format::number($this->area),
            'area_unit' => $this->area_unit->label(),
            'is_featured' => $this->is_featured,
            'property_type' => $this->whenLoaded('propertyType', fn () => $this->propertyType->name),
            'location' => $this->whenLoaded('location', fn () => $this->location->relationLoaded('parent') && $this->location->parent
                ? $this->location->name.', '.$this->location->parent->name
                : $this->location->name),
            'thumbnail' => $this->whenLoaded('thumbnail', fn () => $this->thumbnail?->toPayload($this->title)),
        ];
    }
}
