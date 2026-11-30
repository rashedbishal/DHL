<?php

namespace App\Models;

use App\Enums\LocationType;
use App\Models\Concerns\HasSeo;
use App\Models\Concerns\HasSlug;
use App\Models\Concerns\TracksMediaUsage;
use Database\Factories\LocationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int|null $parent_id
 * @property LocationType $type
 * @property string $name
 * @property string $slug
 * @property string|null $description
 * @property int|null $image_id
 * @property bool $is_featured
 * @property int $sort_order
 * @property-read Location|null $parent
 */
#[Fillable(['parent_id', 'type', 'name', 'slug', 'description', 'image_id', 'is_featured', 'sort_order'])]
class Location extends Model
{
    /** @use HasFactory<LocationFactory> */
    use HasFactory, HasSeo, HasSlug, TracksMediaUsage;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => LocationType::class,
            'is_featured' => 'boolean',
        ];
    }

    public function slugSourceAttribute(): string
    {
        return 'name';
    }

    public function publicPath(?string $slug = null): ?string
    {
        return '/locations/'.($slug ?? $this->slug);
    }

    /**
     * @return BelongsTo<Location, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(Location::class, 'parent_id');
    }

    /**
     * @return HasMany<Location, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(Location::class, 'parent_id');
    }

    /**
     * @return HasMany<Property, $this>
     */
    public function properties(): HasMany
    {
        return $this->hasMany(Property::class);
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function image(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'image_id');
    }

    /**
     * Ids of this location and every location nested below it.
     *
     * @return array<int, int>
     */
    public function descendantIdsAndSelf(): array
    {
        $ids = [$this->id];
        $frontier = [$this->id];

        while ($frontier !== []) {
            $frontier = Location::query()->whereIn('parent_id', $frontier)->pluck('id')->all();
            $ids = [...$ids, ...$frontier];
        }

        return $ids;
    }

    /**
     * Ancestor chain from the top-level location down to this one.
     *
     * @return array<int, Location>
     */
    public function lineage(): array
    {
        $chain = [];
        $node = $this;
        $guard = 0;

        while ($node !== null && $guard++ < 10) {
            array_unshift($chain, $node);
            $node = $node->relationLoaded('parent')
                ? $node->parent
                : ($node->parent_id ? $node->parent()->first() : null);
        }

        return $chain;
    }

    /**
     * Human readable "Area, City, Country" label.
     */
    public function fullName(): string
    {
        return collect($this->lineage())->reverse()->pluck('name')->implode(', ');
    }

    /**
     * Published property counts per location id, including properties listed in
     * nested locations (an area's listings also count towards its city and country).
     *
     * @return array<int, int>
     */
    public static function publishedPropertyCounts(): array
    {
        $parents = static::query()->pluck('parent_id', 'id');
        $direct = Property::query()
            ->published()
            ->toBase()
            ->selectRaw('location_id, COUNT(*) as aggregate')
            ->groupBy('location_id')
            ->pluck('aggregate', 'location_id');

        $totals = [];

        foreach ($direct as $locationId => $count) {
            $node = (int) $locationId;
            $depth = 0;

            while ($node !== 0 && $depth++ < 10) {
                $totals[$node] = ($totals[$node] ?? 0) + (int) $count;
                $node = (int) ($parents[$node] ?? 0);
            }
        }

        return $totals;
    }

    public function mediaReferences(): array
    {
        return ['image' => $this->image_id];
    }
}
