<?php

namespace App\Models;

use App\Enums\ProjectStatus;
use App\Models\Concerns\HasSeo;
use App\Models\Concerns\HasSlug;
use App\Models\Concerns\TracksMediaUsage;
use Carbon\CarbonImmutable;
use Database\Factories\ProjectFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $title
 * @property string $slug
 * @property string|null $tagline
 * @property string|null $short_description
 * @property string|null $description
 * @property string|null $developer
 * @property ProjectStatus $status
 * @property int|null $location_id
 * @property string|null $address
 * @property string|null $starting_price
 * @property string $currency
 * @property CarbonImmutable|null $completion_date
 * @property int|null $total_units
 * @property int|null $cover_image_id
 * @property int|null $brochure_id
 * @property string|null $video_url
 * @property string|null $latitude
 * @property string|null $longitude
 * @property bool $is_featured
 * @property bool $is_published
 * @property int $sort_order
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read Location|null $location
 * @property-read Media|null $coverImage
 * @property-read Media|null $brochure
 */
#[Fillable([
    'title', 'slug', 'tagline', 'short_description', 'description', 'developer', 'status', 'location_id',
    'address', 'starting_price', 'currency', 'completion_date', 'total_units', 'cover_image_id', 'brochure_id',
    'video_url', 'latitude', 'longitude', 'is_featured', 'is_published', 'sort_order',
])]
class Project extends Model
{
    /** @use HasFactory<ProjectFactory> */
    use HasFactory, HasSeo, HasSlug, TracksMediaUsage;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => ProjectStatus::class,
            'starting_price' => 'decimal:2',
            'completion_date' => 'date',
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
        ];
    }

    public function publicPath(?string $slug = null): ?string
    {
        return '/projects/'.($slug ?? $this->slug);
    }

    /**
     * @param  Builder<Project>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('is_published', true);
    }

    /**
     * @return BelongsTo<Location, $this>
     */
    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function coverImage(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'cover_image_id');
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function brochure(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'brochure_id');
    }

    /**
     * @return BelongsToMany<Media, $this>
     */
    public function images(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'project_images')
            ->withPivot(['caption', 'sort_order'])
            ->orderByPivot('sort_order');
    }

    /**
     * @return HasMany<Property, $this>
     */
    public function properties(): HasMany
    {
        return $this->hasMany(Property::class);
    }

    public function mediaReferences(): array
    {
        return [
            'cover_image' => $this->cover_image_id,
            'brochure' => $this->brochure_id,
            'images' => $this->images()->pluck('media.id')->all(),
        ];
    }
}
