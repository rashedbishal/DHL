<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class ImageOptimizer
{
    /** The largest image an admin may send, in kilobytes. The browser shrinks bigger photos to fit first. */
    public const UPLOAD_KB = 1024;

    /** The size a stored image is compressed down to, in kilobytes. */
    public const STORED_KB = 300;

    /**
     * Validation for an admin image upload: any common photo, because the stored
     * copy is always converted. The side limit keeps GD within the memory limit.
     *
     * @return array<int, string>
     */
    public static function rules(bool $required = false): array
    {
        return [$required ? 'required' : 'nullable', 'file', 'mimes:jpeg,jpg,png,webp', 'max:'.self::UPLOAD_KB, 'dimensions:max_width=8000,max_height=8000'];
    }

    /**
     * Extension to store an uploaded image under: "webp" when GD can re-encode it
     * (optimizeAndStore picks the output format from the filename), otherwise the
     * upload's own. WebP keeps transparency and is far smaller than PNG for photos.
     */
    public static function extension(UploadedFile $file): string
    {
        $decodable = match ($file->getMimeType()) {
            'image/jpeg', 'image/jpg' => function_exists('imagecreatefromjpeg'),
            'image/png' => function_exists('imagecreatefrompng'),
            'image/webp' => function_exists('imagecreatefromwebp'),
            default => false,
        };

        return $decodable && function_exists('imagewebp')
            ? 'webp'
            : strtolower($file->getClientOriginalExtension());
    }

    /**
     * Applies a JPEG's EXIF orientation to the pixels. GD drops EXIF when it
     * re-encodes, so without this a phone photo taken in portrait comes out
     * sideways. Same mapping as Intervention Image's orientate() (GD rotates
     * counter-clockwise).
     */
    public static function orient(\GdImage $image, string $jpegPath): \GdImage
    {
        $orientation = function_exists('exif_read_data')
            ? (int) ((@exif_read_data($jpegPath) ?: [])['Orientation'] ?? 1)
            : 1;

        [$angle, $flip] = match ($orientation) {
            2 => [0, true],
            3 => [180, false],
            4 => [180, true],
            5 => [270, true],
            6 => [270, false],
            7 => [90, true],
            8 => [90, false],
            default => [0, false],
        };

        if ($angle !== 0) {
            $rotated = imagerotate($image, $angle, 0);
            if ($rotated !== false) {
                imagedestroy($image);
                $image = $rotated;
            }
        }
        if ($flip) {
            imageflip($image, IMG_FLIP_HORIZONTAL);
        }

        return $image;
    }

    /**
     * Compress and convert uploaded image to optimized WebP / JPEG with max dimension constraint.
     * WebP quality is lowered step by step until the file fits in $maxKb.
     */
    public static function optimizeAndStore(UploadedFile $file, string $path, string $filename, string $disk = 'public', int $maxDim = 1920, int $quality = 80, int $maxKb = self::STORED_KB): bool
    {
        $realPath = $file->getRealPath();
        $mime = $file->getMimeType();

        if (extension_loaded('gd')) {
            $srcImage = match ($mime) {
                'image/jpeg', 'image/jpg' => @imagecreatefromjpeg($realPath),
                'image/png' => @imagecreatefrompng($realPath),
                'image/webp' => @imagecreatefromwebp($realPath),
                default => null,
            };

            if ($srcImage) {
                if (in_array($mime, ['image/jpeg', 'image/jpg'], true)) {
                    $srcImage = self::orient($srcImage, $realPath);
                }

                $width = imagesx($srcImage);
                $height = imagesy($srcImage);

                if ($width > $maxDim || $height > $maxDim) {
                    if ($width >= $height) {
                        $newWidth = $maxDim;
                        $newHeight = (int) round(($height / $width) * $maxDim);
                    } else {
                        $newHeight = $maxDim;
                        $newWidth = (int) round(($width / $height) * $maxDim);
                    }

                    $resized = imagecreatetruecolor(max(1, $newWidth), max(1, $newHeight));
                    imagealphablending($resized, false);
                    imagesavealpha($resized, true);
                    imagecopyresampled($resized, $srcImage, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
                    imagedestroy($srcImage);
                    $srcImage = $resized;
                }

                $tempPath = tempnam(sys_get_temp_dir(), 'opt_img_').'.'.pathinfo($filename, PATHINFO_EXTENSION);

                if (str_ends_with(strtolower($filename), '.webp')) {
                    do {
                        imagewebp($srcImage, $tempPath, $quality);
                        clearstatcache(true, $tempPath);
                        $quality -= 10;
                    } while ($quality >= 40 && filesize($tempPath) > $maxKb * 1024);
                } elseif (str_ends_with(strtolower($filename), '.png')) {
                    imagepng($srcImage, $tempPath, 6);
                } else {
                    imagejpeg($srcImage, $tempPath, $quality);
                }

                imagedestroy($srcImage);

                $stored = Storage::disk($disk)->putFileAs($path, new UploadedFile($tempPath, $filename), $filename);
                @unlink($tempPath);

                if ($stored) {
                    return true;
                }
            }
        }

        return $file->storeAs($path, $filename, $disk) !== false;
    }
}
