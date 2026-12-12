<?php

namespace App\Concerns;

trait HasFacilities
{
    public static function bootHasFacilities(): void
    {
        static::deleting(function ($model) {
            $model->facilities()->detach();
        });
    }
}
