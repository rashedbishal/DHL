<?php

namespace App\Concerns;

trait HasImage
{
    protected static function bootHasImage(): void
    {
        static::deleting(function ($model) {
            if ($model->image) {
                $model->image->delete();
            }
        });
    }
}
