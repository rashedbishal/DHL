<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;

/**
 * Every building photo on the site has one shape, 3:4 upright, so that no
 * building is ever cut. The same rule is in resources/js/lib/image-specs.ts.
 */
class BuildingPhoto implements ValidationRule
{
    private const RATIO = 3 / 4;

    /** One percent, for the rounding when a large photo is made smaller. */
    private const TOLERANCE = 0.01;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $size = $value instanceof UploadedFile ? @getimagesize((string) $value->getRealPath()) : false;

        // A file that is not a picture is refused by the format rule.
        if (! $size || ! $size[1]) {
            return;
        }

        [$width, $height] = $this->turned($value) ? [$size[1], $size[0]] : $size;

        if (abs($width / $height - self::RATIO) / self::RATIO > self::TOLERANCE) {
            $fail("{$value->getClientOriginalName()} is {$width} × {$height} px. Building photos must be 3:4 upright, for example 1500 × 2000 px. Crop the photo to 3:4 and choose it again.");
        }
    }

    /** A phone often saves an upright photo lying down, with a note to turn it. */
    private function turned(UploadedFile $file): bool
    {
        $notes = $file->getMimeType() === 'image/jpeg' && function_exists('exif_read_data')
            ? @exif_read_data((string) $file->getRealPath())
            : false;

        return (int) ($notes['Orientation'] ?? 1) >= 5;
    }
}
