<?php

namespace App\Models;

use App\Enums\MediaType;
use Carbon\CarbonImmutable;
use Database\Factories\MediaFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

/**
 * @property int $id
 * @property string $disk
 * @property string $path
 * @property string $original_name
 * @property string $mime_type
 * @property string $extension
 * @property MediaType $type
 * @property int $size
 * @property int|null $width
 * @property int|null $height
 * @property string|null $alt
 * @property string|null $title
 * @property string|null $folder
 * @property array<int, string>|null $variants
 * @property int|null $uploaded_by
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable(['alt', 'title', 'folder'])]
class Media extends Model
{
    /** @use HasFactory<MediaFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => MediaType::class,
            'variants' => 'array',
            'size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
        ];
    }

    /**
     * @return HasMany<MediaUsage, $this>
     */
    public function usages(): HasMany
    {
        return $this->hasMany(MediaUsage::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function url(): string
    {
        return Storage::disk($this->disk)->url($this->path);
    }

    /**
     * Responsive `srcset` built from the generated WebP variants.
     */
    public function srcset(): ?string
    {
        if (empty($this->variants)) {
            return null;
        }

        $disk = Storage::disk($this->disk);

        return collect($this->variants)
            ->sortKeys()
            ->map(fn (string $path, int|string $width): string => $disk->url($path).' '.$width.'w')
            ->implode(', ');
    }

    /**
     * URL of the variant closest to (but not below) the requested width.
     */
    public function urlForWidth(int $width): string
    {
        $variant = collect($this->variants ?? [])
            ->sortKeys()
            ->first(fn (string $path, int|string $variantWidth): bool => (int) $variantWidth >= $width);

        return $variant ? Storage::disk($this->disk)->url($variant) : $this->url();
    }

    /**
     * Serialized representation shared with the frontend.
     *
     * @return array{id: int, type: string, url: string, srcset: string|null, alt: string, width: int|null, height: int|null, mime_type: string, name: string}
     */
    public function toPayload(?string $fallbackAlt = null): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'url' => $this->url(),
            'srcset' => $this->srcset(),
            'alt' => $this->alt ?: ($fallbackAlt ?? ''),
            'width' => $this->width,
            'height' => $this->height,
            'mime_type' => $this->mime_type,
            'name' => $this->title ?: $this->original_name,
        ];
    }
}
