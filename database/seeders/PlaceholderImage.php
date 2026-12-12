<?php

namespace Database\Seeders;

use Illuminate\Support\Facades\Storage;

/**
 * Writes a plain WebP placeholder to the public disk, so seeded records point
 * at files that exist until real photos are uploaded.
 */
class PlaceholderImage
{
    public static function store(string $path, int $width = 1600, int $height = 1000, int $shade = 0): void
    {
        if (Storage::disk('public')->exists($path)) {
            return;
        }

        $image = imagecreatetruecolor(max(1, $width), max(1, $height));
        imagefill($image, 0, 0, (int) imagecolorallocate($image, min(255, max(0, 29 + $shade)), min(255, max(0, 42 + $shade)), min(255, max(0, 38 + $shade))));
        $ink = (int) imagecolorallocate($image, 246, 242, 236);
        $label = 'PLACEHOLDER IMAGE';
        imagestring($image, 5, (int) (($width - strlen($label) * imagefontwidth(5)) / 2), (int) ($height / 2), $label, $ink);

        ob_start();
        imagewebp($image, null, 80);
        Storage::disk('public')->put($path, (string) ob_get_clean());
        imagedestroy($image);
    }
}
