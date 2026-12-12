<?php

namespace App\Concerns;

trait HasTags
{
    public static function bootHasTags(): void
    {
        static::deleting(function ($model) {
            $model->tags()->detach();
        });
    }
}
