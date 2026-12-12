<?php

namespace App\Support;

/** Shapes an image URL into the `MediaItem` the storefront components read. */
class Media
{
    /**
     * @return array<string, mixed>|null
     */
    public static function image(?string $url, string $alt = '', int|string $id = 0): ?array
    {
        return $url ? [
            'id' => $id,
            'type' => 'image',
            'url' => $url,
            'srcset' => null,
            'alt' => $alt,
            'width' => null,
            'height' => null,
            'mime_type' => 'image/webp',
            'name' => basename($url),
        ] : null;
    }
}
