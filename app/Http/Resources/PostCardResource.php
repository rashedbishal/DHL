<?php

namespace App\Http\Resources;

use App\Models\Post;
use App\Support\Markdown;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Post
 */
class PostCardResource extends JsonResource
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
            'excerpt' => $this->excerpt ?: Markdown::excerpt($this->body, 180),
            'published_at' => $this->published_at?->toIso8601String(),
            'published_at_formatted' => $this->published_at?->format('j M Y'),
            'reading_minutes' => $this->readingMinutes(),
            'category' => $this->whenLoaded('category', fn () => $this->category
                ? ['name' => $this->category->name, 'url' => $this->category->publicPath()]
                : null),
            'cover_image' => $this->whenLoaded('coverImage', fn () => $this->coverImage?->toPayload($this->title)),
        ];
    }
}
