<?php

namespace App\Http\Resources;

use App\Models\Media;
use App\Models\Property;
use App\Support\Format;
use App\Support\Markdown;
use App\Support\VideoEmbed;
use Illuminate\Http\Request;

/**
 * @mixin Property
 */
class PropertyResource extends PropertyCardResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $embed = VideoEmbed::parse($this->video_url);

        return [
            ...parent::toArray($request),
            'reference_code' => $this->reference_code,
            'short_description' => $this->short_description,
            'description_html' => Markdown::toHtml($this->description),
            'address' => $this->address,
            'location_full' => $this->location->fullName(),
            'location_url' => $this->location->publicPath(),
            'property_type_url' => $this->propertyType->publicPath(),
            'land_area' => Format::number($this->land_area),
            'land_area_unit' => $this->land_area_unit?->label(),
            'year_built' => $this->year_built,
            'latitude' => $this->latitude !== null ? (float) $this->latitude : null,
            'longitude' => $this->longitude !== null ? (float) $this->longitude : null,
            'published_at' => $this->published_at?->toIso8601String(),
            'images' => $this->images->map(fn (Media $media): array => [
                ...$media->toPayload($this->title),
                'caption' => $media->pivot->caption ?? null,
            ])->values()->all(),
            'floor_plans' => $this->floorPlans->map(fn ($plan): array => [
                'id' => $plan->id,
                'title' => $plan->title,
                'area_label' => $plan->area_label,
                'description' => $plan->description,
                'media' => $plan->media->toPayload($plan->title.' floor plan'),
            ])->all(),
            'specifications' => $this->specifications->map(fn ($spec): array => ['label' => $spec->label, 'value' => $spec->value])->all(),
            'amenities' => $this->amenities->map(fn ($amenity): array => ['name' => $amenity->name, 'icon' => $amenity->icon])->all(),
            'video' => $this->video
                ? ['type' => 'upload', 'url' => $this->video->url(), 'mime_type' => $this->video->mime_type]
                : ($embed ? ['type' => $embed['provider'], 'url' => $embed['embed_url'], 'mime_type' => null] : null),
            'project' => $this->project && $this->project->is_published
                ? ['title' => $this->project->title, 'url' => $this->project->publicPath()]
                : null,
        ];
    }
}
