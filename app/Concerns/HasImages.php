<?php

namespace App\Concerns;

trait HasImages
{
    public static function bootHasImages(): void
    {
        static::deleting(function ($model) {
            $model->images()->each(function ($image) {
                $image->delete();
            });
        });
    }
}
