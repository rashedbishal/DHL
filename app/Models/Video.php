<?php

namespace App\Models;

use App\Enums\VideoSource;
use App\Models\Concerns\TracksMediaUsage;
use Carbon\CarbonImmutable;
use Database\Factories\VideoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string $title
 * @property string|null $description
 * @property VideoSource $source
 * @property string|null $external_url
 * @property int|null $media_id
 * @property int|null $thumbnail_id
 * @property int|null $duration_seconds
 * @property CarbonImmutable|null $recorded_at
 * @property bool $is_published
 * @property int $sort_order
 * @property CarbonImmutable|null $created_at
 * @property-read Media|null $media
 * @property-read Media|null $thumbnail
 */
#[Fillable(['title', 'description', 'source', 'external_url', 'media_id', 'thumbnail_id', 'duration_seconds', 'recorded_at', 'is_published', 'sort_order'])]
class Video extends Model
{
    /** @use HasFactory<VideoFactory> */
    use HasFactory, TracksMediaUsage;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['source' => VideoSource::class, 'recorded_at' => 'date', 'duration_seconds' => 'integer', 'is_published' => 'boolean'];
    }

    /**
     * @param  Builder<Video>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('is_published', true)->orderBy('sort_order')->orderBy('id');
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'media_id');
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function thumbnail(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'thumbnail_id');
    }

    public function mediaReferences(): array
    {
        return ['media' => $this->media_id, 'thumbnail' => $this->thumbnail_id];
    }
}
