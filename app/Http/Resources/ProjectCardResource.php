<?php

namespace App\Http\Resources;

use App\Models\Project;
use App\Support\Format;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Project
 */
class ProjectCardResource extends JsonResource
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
            'tagline' => $this->tagline,
            'short_description' => $this->short_description,
            'status' => ['value' => $this->status->value, 'label' => $this->status->label()],
            'location' => $this->whenLoaded('location', fn () => $this->location?->name),
            'starting_price_formatted' => Format::price($this->starting_price, $this->currency),
            'completion_date' => $this->completion_date?->format('M Y'),
            'cover_image' => $this->whenLoaded('coverImage', fn () => $this->coverImage?->toPayload($this->title)),
        ];
    }
}
