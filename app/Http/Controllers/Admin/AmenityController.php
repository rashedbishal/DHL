<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Cms\Icons;
use App\Models\Amenity;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<Amenity>
 */
class AmenityController extends ResourceController
{
    protected function model(): string
    {
        return Amenity::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.amenities';
    }

    protected function labels(): array
    {
        return ['title' => 'Amenities', 'singular' => 'Amenity', 'description' => 'Features that can be ticked on each property.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Amenity',
            'fields' => [
                Field::text('name', 'Name')->required()->max(100),
                SlugField::make('amenities', $model),
                Field::select('icon', 'Icon', Icons::OPTIONS),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'icon', 'label' => '', 'type' => 'icon'],
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'properties_count', 'label' => 'Properties', 'type' => 'number'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['icon' => $model->icon, 'name' => $model->name, 'properties_count' => $model->properties_count];
    }

    protected function searchable(): array
    {
        return ['name'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->withCount('properties')->orderBy('sort_order')->orderBy('name');
    }
}
