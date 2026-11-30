<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

/**
 * URL slug input shared by all sluggable modules.
 */
class SlugField
{
    public static function make(string $table, ?Model $model): Field
    {
        return Field::text('slug', 'URL slug')
            ->max(190)
            ->help('Lowercase words separated by hyphens. Leave blank to generate it from the title. Changing it later automatically creates a 301 redirect from the old URL.')
            ->withRules([
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique($table, 'slug')->ignore($model?->getKey()),
            ]);
    }
}
