<?php

namespace App\Models\Properties;

use App\Concerns\HasDetails;
use App\Concerns\HasFacilities;
use App\Concerns\HasImage;
use App\Concerns\HasTags;
use App\Concerns\HasVideo;
use App\Models\Config\DataGap;
use App\Models\Config\Details;
use App\Models\Config\Facility;
use App\Models\Config\Location;
use App\Models\Config\ProjectType;
use App\Models\Config\Tag;
use App\Models\Visual\FloorPlan;
use App\Models\Visual\Image;
use App\Models\Visual\ProjectImage;
use App\Models\Visual\Video;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;
use Illuminate\Database\Eloquent\Relations\MorphToMany;
use Illuminate\Support\Str;

/**
 * @property string $project_id
 * @property-read ProjectType $projectType
 */
class Project extends Model
{
    use HasDetails, HasFacilities, HasImage, HasTags, HasVideo;

    /** @use HasFactory<Factory<static>> */
    use HasFactory;

    protected $fillable = [
        'name',
        'location',
        'google_map_url',
        'floors',
        'size',
        'description',
        'price',
        'construction_start_date',
        'handover_date',
        'isFeatured',
        'project_id',
    ];

    public function getRouteKeyName()
    {
        return 'slug';
    }

    protected static function booted()
    {
        static::saving(function ($tag) {
            if ($tag->isDirty('name')) {
                $tag->slug = Str::slug($tag->name);
            }
        });
    }

    /** @return Attribute<mixed, mixed> */
    protected function slug(): Attribute
    {
        return Attribute::make(
            get: fn ($value) => $value,
            set: fn ($value) => Str::slug($value),
        );
    }

    public function resolveRouteBinding($value, $field = null)
    {
        // Links, the sitemap and SEO all use the `slug` column (Str::slug of the name, rebuilt on every
        // rename), so match that first. Names with "&", ".", "'" etc. slugify differently from a plain
        // lower-case/space-to-dash, which is why matching on the name alone 404'd them. The name match
        // stays as a fallback for older rows and bookmarks.
        return $this->where('slug', $value)->first()
            ?? $this->whereRaw("REPLACE(LOWER(name), ' ', '-') = ?", [$value])->firstOrFail();
    }

    /** @return BelongsTo<ProjectType, $this> */
    public function projectType(): BelongsTo
    {
        return $this->belongsTo(ProjectType::class, 'project_type_id', 'id');
    }

    /** @return HasMany<ProjectImage, $this> */
    public function projectImages(): HasMany
    {
        return $this->hasMany(ProjectImage::class, 'project_id', 'project_id');
    }

    /** @return HasMany<FloorPlan, $this> */
    public function floorPlans(): HasMany
    {
        return $this->hasMany(FloorPlan::class)->orderBy('sort_order')->orderBy('id');
    }

    /** @return HasMany<DataGap, $this> */
    public function dataGaps(): HasMany
    {
        return $this->hasMany(DataGap::class)->orderBy('id');
    }

    /** @return MorphOne<Image, $this> */
    public function image(): MorphOne
    {
        return $this->morphOne(Image::class, 'imageable', 'imageable_type', 'imageable_id', 'project_id');
    }

    /** @return MorphOne<Video, $this> */
    public function video(): MorphOne
    {
        return $this->morphOne(Video::class, 'videoable', 'videoable_type', 'videoable_id', 'project_id');
    }

    /** @return MorphOne<Details, $this> */
    public function details(): MorphOne
    {
        return $this->morphOne(Details::class, 'detailable', 'detailable_type', 'detailable_id', 'project_id');
    }

    /** @return MorphToMany<Facility, $this> */
    public function facilities(): MorphToMany
    {
        return $this->morphToMany(Facility::class, 'facilitable', 'facilitable', 'facilitable_id', 'facility_id', 'project_id', 'id');
    }

    /** @return MorphToMany<Tag, $this> */
    public function tags(): MorphToMany
    {
        return $this->morphToMany(Tag::class, 'taggable', 'taggable', 'taggable_id', 'tag_id', 'project_id', 'id');
    }

    /** @return BelongsTo<Location, $this> */
    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class, 'location_id', 'id');
    }
}
