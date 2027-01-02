<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Shapes an image URL into the `MediaItem` the storefront components read. */
class Media
{
    /**
     * @return array<string, mixed>|null
     */
    public static function image(?string $url, string $alt = '', int|string $id = 0): ?array
    {
        if (! $url) {
            return null;
        }

        [$width, $height] = self::size($url);

        return [
            'id' => $id,
            'type' => 'image',
            'url' => $url,
            'srcset' => null,
            'alt' => $alt,
            'width' => $width,
            'height' => $height,
            'mime_type' => 'image/webp',
            'name' => basename($url),
        ];
    }

    /**
     * The size of a stored picture, so the page can keep its place while it loads.
     *
     * @return array{int|null, int|null}
     */
    private static function size(string $url): array
    {
        $path = Str::after((string) parse_url($url, PHP_URL_PATH), '/storage/');
        $file = Storage::disk('public')->path(rawurldecode($path));
        $size = ! str_contains($path, '..') && is_file($file) ? @getimagesize($file) : false;

        return $size ? [$size[0], $size[1]] : [null, null];
    }
}
