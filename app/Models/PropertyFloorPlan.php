<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $property_id
 * @property int $media_id
 * @property string $title
 * @property string|null $area_label
 * @property string|null $description
 * @property int $sort_order
 * @property-read Media $media
 */
#[Fillable(['media_id', 'title', 'area_label', 'description', 'sort_order'])]
class PropertyFloorPlan extends Model
{
    public $timestamps = false;

    /**
     * @return BelongsTo<Media, $this>
     */
    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }
}
