<?php

namespace App\Services;

use App\Enums\MediaType;
use App\Exceptions\MediaInUseException;
use App\Models\Media;
use App\Models\User;
use GdImage;
use Illuminate\Database\QueryException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Stores, optimises, replaces and deletes media library files.
 */
class MediaService
{
    /**
     * Map of allowed MIME types to [MediaType, extension].
     *
     * @return array<string, array{0: MediaType, 1: string}>
     */
    public static function allowedMimeTypes(): array
    {
        $map = [];

        foreach (config('media.types') as $type => $mimes) {
            foreach ($mimes as $mime => $extension) {
                $map[$mime] = [MediaType::from($type), $extension];
            }
        }

        return $map;
    }

    /**
     * Store a new upload in the media library.
     */
    public function store(UploadedFile $file, ?User $uploader = null, ?string $folder = null, ?string $alt = null): Media
    {
        [$type, $extension, $dimensions] = $this->inspect($file);

        $media = new Media;
        $media->fill(['alt' => $alt, 'folder' => $folder]);
        $media->disk = config('media.disk');
        $media->uploaded_by = $uploader?->id;

        $this->writeFile($media, $file, $type, $extension, $dimensions);

        try {
            $media->save();
        } catch (\Throwable $exception) {
            $this->deleteFiles($media->disk, $media->path, $media->variants ?? []);

            throw $exception;
        }

        return $media;
    }

    /**
     * Replace the file behind an existing media item, keeping its id so every
     * page, property and setting that references it updates automatically.
     */
    public function replace(Media $media, UploadedFile $file): Media
    {
        [$type, $extension, $dimensions] = $this->inspect($file);

        if ($type !== $media->type) {
            throw ValidationException::withMessages([
                'file' => "The replacement must be a {$media->type->value} file.",
            ]);
        }

        $oldPath = $media->path;
        $oldVariants = $media->variants ?? [];

        $this->writeFile($media, $file, $type, $extension, $dimensions);
        $media->save();

        $this->deleteFiles($media->disk, $oldPath, $oldVariants);

        return $media;
    }

    /**
     * Delete a media item unless it is still referenced anywhere.
     *
     * @throws MediaInUseException
     */
    public function delete(Media $media): void
    {
        $usageCount = $media->usages()->count();

        if ($usageCount > 0) {
            throw new MediaInUseException($usageCount);
        }

        try {
            DB::transaction(fn () => $media->delete());
        } catch (QueryException) {
            // A foreign key still references the file (e.g. a gallery pivot row).
            throw new MediaInUseException(1);
        }

        $this->deleteFiles($media->disk, $media->path, $media->variants ?? []);
    }

    /**
     * Detect the real type of an upload from its contents.
     *
     * @return array{0: MediaType, 1: string, 2: array{0: int, 1: int}|null}
     */
    private function inspect(UploadedFile $file): array
    {
        $mime = (string) $file->getMimeType();
        $allowed = self::allowedMimeTypes();

        if (! isset($allowed[$mime])) {
            throw ValidationException::withMessages(['file' => 'This file type is not allowed.']);
        }

        [$type, $extension] = $allowed[$mime];
        $dimensions = null;

        if ($type === MediaType::Image) {
            $info = @getimagesize($file->getRealPath());

            if ($info === false || $info[0] < 1 || $info[1] < 1) {
                throw ValidationException::withMessages(['file' => 'The image could not be read.']);
            }

            if (config('media.max_pixels') < $info[0] * $info[1]) {
                throw ValidationException::withMessages(['file' => 'The image dimensions are too large.']);
            }

            $dimensions = [$info[0], $info[1]];
        }

        return [$type, $extension, $dimensions];
    }

    /**
     * Write the original file and its responsive variants, updating the model attributes.
     *
     * @param  array{0: int, 1: int}|null  $dimensions
     */
    private function writeFile(Media $media, UploadedFile $file, MediaType $type, string $extension, ?array $dimensions): void
    {
        $disk = Storage::disk($media->disk);
        $directory = 'media/'.now()->format('Y/m');
        $baseName = Str::limit(Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME)), 80, '') ?: $type->value;
        $baseName .= '-'.Str::lower(Str::random(8));

        $path = $disk->putFileAs($directory, $file, $baseName.'.'.$extension);

        if ($path === false) {
            throw ValidationException::withMessages(['file' => 'The file could not be stored.']);
        }

        $media->path = $path;
        $media->original_name = Str::limit($file->getClientOriginalName(), 250, '');
        $media->mime_type = (string) $file->getMimeType();
        $media->extension = $extension;
        $media->type = $type;
        $media->size = (int) $file->getSize();
        $media->width = $dimensions[0] ?? null;
        $media->height = $dimensions[1] ?? null;
        $media->variants = null;

        if ($type === MediaType::Image && $extension !== 'gif') {
            $this->generateVariants($media, $file, $directory, $baseName);
        }
    }

    /**
     * Generate WebP variants at the configured widths (never upscaling).
     */
    private function generateVariants(Media $media, UploadedFile $file, string $directory, string $baseName): void
    {
        $source = @imagecreatefromstring((string) file_get_contents($file->getRealPath()));

        if (! $source instanceof GdImage) {
            return;
        }

        $source = $this->applyExifOrientation($source, $file);
        $width = imagesx($source);
        $height = imagesy($source);
        $media->width = $width;
        $media->height = $height;

        $disk = Storage::disk($media->disk);
        $variants = [];
        $widths = array_filter(config('media.variant_widths'), fn (int $target): bool => $target < $width);
        $widths[] = min($width, max(config('media.variant_widths')));

        foreach (array_unique($widths) as $targetWidth) {
            $targetHeight = (int) round($height * ($targetWidth / $width));
            $resized = $targetWidth === $width ? $source : imagescale($source, $targetWidth, $targetHeight, IMG_BICUBIC);

            if (! $resized instanceof GdImage) {
                continue;
            }

            imagepalettetotruecolor($resized);
            imagealphablending($resized, true);
            imagesavealpha($resized, true);

            ob_start();
            imagewebp($resized, null, config('media.webp_quality'));
            $contents = (string) ob_get_clean();

            $variantPath = $directory.'/'.$baseName.'-'.$targetWidth.'w.webp';

            if ($disk->put($variantPath, $contents)) {
                $variants[$targetWidth] = $variantPath;
            }

            if ($resized !== $source) {
                imagedestroy($resized);
            }
        }

        imagedestroy($source);
        ksort($variants);
        $media->variants = $variants ?: null;
    }

    private function applyExifOrientation(GdImage $image, UploadedFile $file): GdImage
    {
        if ($file->getMimeType() !== 'image/jpeg' || ! function_exists('exif_read_data')) {
            return $image;
        }

        $exif = @exif_read_data($file->getRealPath());
        $angle = match ((int) ($exif['Orientation'] ?? 1)) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, 0);

        return $rotated instanceof GdImage ? $rotated : $image;
    }

    /**
     * @param  array<int|string, string>  $variants
     */
    private function deleteFiles(string $disk, ?string $path, array $variants): void
    {
        $paths = array_values(array_filter([$path, ...array_values($variants)]));

        if ($paths !== []) {
            Storage::disk($disk)->delete($paths);
        }
    }
}
