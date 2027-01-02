<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\Storage;

/**
 * Writes sample photography to the public disk, so seeded records point at
 * files that exist until real photos are uploaded. Each file is a different
 * crop of one of the theme's four reference photographs.
 */
class PlaceholderImage
{
    private const SOURCES = ['hero-exterior', 'living-room', 'wellness', 'interior-composite'];

    public static function store(string $path, int $width = 1600, int $height = 1000, int $shade = 0, bool $force = false): void
    {
        if (! $force && Storage::disk('public')->exists($path)) {
            return;
        }

        $seed = crc32($path.'|'.$shade);
        $source = imagecreatefromwebp(resource_path('js/assets/practice/'.self::SOURCES[$seed % count(self::SOURCES)].'.webp'));

        if ($source === false) {
            return;
        }

        $sourceWidth = imagesx($source);
        $sourceHeight = imagesy($source);

        // The largest crop with the target's aspect ratio, then zoomed in a
        // little (1.0x to 1.5x) and slid around so no two files look alike.
        $ratio = max(1, $width) / max(1, $height);
        $cropWidth = min($sourceWidth, (int) round($sourceHeight * $ratio));
        $cropHeight = (int) round($cropWidth / $ratio);
        $zoom = 1 + (($seed >> 3) % 51) / 100;
        $cropWidth = max(1, (int) round($cropWidth / $zoom));
        $cropHeight = max(1, (int) round($cropHeight / $zoom));
        $x = (int) round(($sourceWidth - $cropWidth) * ((($seed >> 9) % 101) / 100));
        $y = (int) round(($sourceHeight - $cropHeight) * ((($seed >> 17) % 101) / 100));

        $image = imagecreatetruecolor(max(1, $width), max(1, $height));
        imagecopyresampled($image, $source, 0, 0, $x, $y, max(1, $width), max(1, $height), $cropWidth, $cropHeight);

        ob_start();
        imagewebp($image, null, 82);
        Storage::disk('public')->put($path, (string) ob_get_clean());
        imagedestroy($image);
        imagedestroy($source);
    }
}
