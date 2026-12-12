<?php

namespace App\Concerns;

trait HasProjects
{
    protected static function bootProjects(): void
    {
        static::deleting(function ($model) {
            if ($model->image) {
                $model->projects->detach();
            }
        });
    }
}
