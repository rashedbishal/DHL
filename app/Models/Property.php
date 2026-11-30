<?php

namespace App\Models;

use App\Enums\AreaUnit;
use App\Enums\ListingType;
use App\Enums\PricePeriod;
use App\Enums\PropertyStatus;
use App\Models\Concerns\HasSeo;
use App\Models\Concerns\HasSlug;
use App\Models\Concerns\TracksMediaUsage;
use Carbon\CarbonImmutable;
use Database\Factories\PropertyFactory;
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
 * @property string|null $reference_code
 * @property string|null $short_description
 * @property string|null $description
 * @property int $property_type_id
 * @property int|null $project_id
 * @property int $location_id
 * @property ListingType $listing_type
 * @property PropertyStatus $status
 * @property string|null $price
 * @property string $currency
 * @property PricePeriod|null $price_period
 * @property string|null $address
 * @property int|null $bedrooms
 * @property int|null $bathrooms
 * @property string|null $area
 * @property AreaUnit $area_unit
 * @property string|null $land_area
 * @property AreaUnit|null $land_area_unit
 * @property int|null $year_built
 * @property int|null $thumbnail_id
 * @property int|null $video_id
 * @property string|null $video_url
 * @property string|null $latitude
 * @property string|null $longitude
 * @property bool $is_featured
 * @property bool $is_published
 * @property CarbonImmutable|null $published_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read PropertyType $propertyType
 * @property-read Location $location
 * @property-read Project|null $project
 * @property-read Media|null $thumbnail
 * @property-read Media|null $video
 */
#[Fillable([
    'title', 'slug', 'reference_code', 'short_description', 'description', 'property_type_id', 'project_id',
    'location_id', 'listing_type', 'status', 'price', 'currency', 'price_period', 'address', 'bedrooms',
    'bathrooms', 'area', 'area_unit', 'land_area', 'land_area_unit', 'year_built', 'thumbnail_id', 'video_id',
    'video_url', 'latitude', 'longitude', 'is_featured', 'is_published',
])]
class Property extends Model
{
    /** @use HasFactory<PropertyFactory> */
    use HasFactory, HasSeo, HasSlug, TracksMediaUsage;

    public static function booted(): void
    {
        static::saving(function (Property $property): void {
            if ($property->is_published && $property->published_at === null) {
                $property->published_at = now();
            }
        });
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'listing_type' => ListingType::class,
            'status' => PropertyStatus::class,
            'price_period' => PricePeriod::class,
            'area_unit' => AreaUnit::class,
            'land_area_unit' => AreaUnit::class,
            'price' => 'decimal:2',
            'area' => 'decimal:2',
            'land_area' => 'decimal:2',
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'is_featured' => 'boolean',
            'is_published' => 'boolean',
            'published_at' => 'datetime',
        ];
    }

    public function publicPath(?string $slug = null): ?string
    {
        return '/properties/'.($slug ?? $this->slug);
    }

    /**
     * @param  Builder<Property>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('is_published', true);
    }

    /**
     * @return BelongsTo<PropertyType, $this>
     */
    public function propertyType(): BelongsTo
    {
        return $this->belongsTo(PropertyType::class);
    }

    /**
     * @return BelongsTo<Location, $this>
     */
    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function thumbnail(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'thumbnail_id');
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function video(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'video_id');
    }

    /**
     * @return BelongsToMany<Media, $this>
     */
    public function images(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'property_images')
            ->withPivot(['caption', 'sort_order'])
            ->orderByPivot('sort_order');
    }

    /**
     * @return HasMany<PropertyFloorPlan, $this>
     */
    public function floorPlans(): HasMany
    {
        return $this->hasMany(PropertyFloorPlan::class)->orderBy('sort_order');
    }

    /**
     * @return HasMany<PropertySpecification, $this>
     */
    public function specifications(): HasMany
    {
        return $this->hasMany(PropertySpecification::class)->orderBy('sort_order');
    }

    /**
     * @return BelongsToMany<Amenity, $this>
     */
    public function amenities(): BelongsToMany
    {
        return $this->belongsToMany(Amenity::class)->orderBy('sort_order');
    }

    /**
     * @return HasMany<Inquiry, $this>
     */
    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class);
    }

    public function mediaReferences(): array
    {
        return [
            'thumbnail' => $this->thumbnail_id,
            'video' => $this->video_id,
            'images' => $this->images()->pluck('media.id')->all(),
            'floor_plans' => $this->floorPlans()->pluck('media_id')->all(),
        ];
    }
}
