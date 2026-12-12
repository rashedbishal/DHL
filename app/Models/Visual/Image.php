<?php

namespace App\Models\Visual;

use App\Models\Properties\Project;
use App\Models\Releases\MediaCoverage;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * @property string|null $path
 * @property string|null $imageable_type
 * @property int|string|null $imageable_id
 */
class Image extends Model
{
    /** @use HasFactory<Factory<static>> */
    use HasFactory;

    /** @return Attribute<mixed, mixed> */
    protected function path(): Attribute
    {
        $path = '';

        if (! is_null($this->imageable_type)) {
            $type = match ($this->imageable_type) {
                'App\Models\Visual\Gallery' => 'gallery',
                'App\Models\Releases\MediaCoverage' => 'media',
                'App\Models\Releases\Popup' => 'popup',
                'App\Models\Properties\Project' => 'project',
                default => null,
            };

            if ($type == 'gallery') {
                switch ($this->imageable_id) {
                    case 1:
                        $path = 'storage/gallery/project-handover/';
                        break;
                    case 2:
                        $path = 'storage/gallery/project-inauguration/';
                        break;
                    case 3:
                        $path = 'storage/gallery/construction-images/';
                        break;
                    case 4:
                        $path = 'storage/gallery/event-activity/';
                        break;
                    default:
                        abort(503);
                }
            } elseif ($type == 'project') {
                $path = 'storage/properties/propertyThumbs/';
            } elseif ($type == 'media') {
                $path = 'storage/media/';
            } elseif ($type == 'popup') {
                $path = 'storage/popup/';
            }
        }

        return Attribute::make(
            get: fn ($value) => $value ? asset($path.$value) : null,
            set: fn ($value) => $value,
        );
    }

    /** @return MorphTo<Model, $this> */
    public function gallery(): MorphTo
    {
        return $this->morphTo(Gallery::class, 'imageable_type', 'imageable_id', 'id');
    }

    /** @return MorphTo<Model, $this> */
    public function mediaCoverage(): MorphTo
    {
        return $this->morphTo(MediaCoverage::class, 'imageable_type', 'imageable_id', 'id');
    }

    /** @return MorphTo<Model, $this> */
    public function project(): MorphTo
    {
        return $this->morphTo(Project::class, 'imageable_type', 'imageable_id', 'project_id');
    }
}
