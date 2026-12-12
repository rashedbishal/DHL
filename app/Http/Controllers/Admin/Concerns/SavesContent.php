<?php

namespace App\Http\Controllers\Admin\Concerns;

use App\Services\ImageOptimizer;
use Closure;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Shared behaviour of the admin edit screens (admin/resource/form).
 */
trait SavesContent
{
    /** The size limit, in kilobytes, of most image uploads. */
    private const IMAGE_MAX_KB = 300;

    /**
     * @return array<int, mixed>
     */
    private function webpRules(bool $required = false, int $maxKb = self::IMAGE_MAX_KB): array
    {
        return [$required ? 'required' : 'nullable', 'file', 'mimes:webp', 'max:'.$maxKb];
    }

    /** Stores an optimised copy on the public disk and returns its file name. */
    private function storeImage(UploadedFile $file, string $folder, string $prefix, int $maxDimension = 1920): string
    {
        $name = $prefix.'-'.time().'-'.Str::random(8).'.'.ImageOptimizer::extension($file);

        if (! ImageOptimizer::optimizeAndStore($file, $folder, $name, 'public', $maxDimension, 80)) {
            throw new \RuntimeException("Failed to store the image {$folder}/{$name}");
        }

        return $name;
    }

    private function deleteFile(string $folder, ?string $name): void
    {
        if ($name) {
            Storage::disk('public')->delete("{$folder}/{$name}");
        }
    }

    /**
     * Runs a save. A failure is logged and reported to the admin in plain words.
     */
    private function attempt(Closure $save, string $success): bool
    {
        try {
            $save();
        } catch (\Throwable $e) {
            report($e);
            Inertia::flash('toast', ['type' => 'error', 'message' => 'That could not be saved. Please try again.']);

            return false;
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => $success]);

        return true;
    }

    /**
     * @param  array{title: string, singular: string, description?: string, index: ?string}  $resource
     * @param  array{id: int|string, title: string, can_delete?: bool, view_url?: string}|null  $item
     * @param  array<int, array<string, mixed>>  $groups
     * @param  array<string, mixed>  $values
     */
    private function editor(array $resource, ?array $item, array $groups, array $values, ?string $submitUrl = null): Response
    {
        $index = $resource['index'];

        return Inertia::render('admin/resource/form', [
            'resource' => [
                'title' => $resource['title'],
                'singular' => $resource['singular'],
                'description' => $resource['description'] ?? '',
                'capabilities' => ['create' => true, 'delete' => true, 'row_link' => 'edit'],
                'routes' => ['index' => $index, 'create' => null, 'base' => $index],
            ],
            'item' => $item ? ['view_url' => null, 'can_delete' => false, ...$item] : null,
            'groups' => $groups,
            'values' => $values,
            'submitUrl' => $submitUrl,
        ]);
    }
}
