<?php

namespace App\Models\Visual;

use App\Concerns\HasImages;
use App\Concerns\HasVideos;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Gallery extends Model
{
    /** @use HasFactory<Factory<static>> */
    use HasFactory;

    use HasImages, HasVideos;

    protected $fillable = ['type'];

    /** @return MorphMany<Image, $this> */
    public function images(): MorphMany
    {
        return $this->morphMany(Image::class, 'imageable', 'imageable_type', 'imageable_id', 'id');
    }

    /** @return MorphMany<Video, $this> */
    public function videos(): MorphMany
    {
        return $this->morphMany(Video::class, 'videoable', 'videoable_type', 'videoable_id', 'id');
    }
}
