<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Enums\LocationType;
use App\Models\Location;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<Location>
 */
class LocationController extends ResourceController
{
    protected function model(): string
    {
        return Location::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.locations';
    }

    protected function labels(): array
    {
        return ['title' => 'Locations', 'singular' => 'Location', 'description' => 'Countries, cities and areas. Nest areas under cities and cities under countries.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Location',
            'fields' => [
                Field::text('name', 'Name')->required()->max(120),
                Field::select('type', 'Type', LocationType::labels())->required()->default('city'),
                Field::select('parent_id', 'Parent location')->source('locations')->help('E.g. the city an area belongs to.'),
                SlugField::make('locations', $model),
                Field::textarea('description', 'Description')->max(3000),
                Field::image('image_id', 'Image'),
                Field::boolean('is_featured', 'Feature on the homepage locations section'),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function extraRules(?Model $model): array
    {
        return [
            'parent_id' => [function (string $attribute, mixed $value, Closure $fail) use ($model): void {
                if ($model && $value && in_array((int) $value, $model->descendantIdsAndSelf(), true)) {
                    $fail('A location cannot be nested inside itself or one of its sub-locations.');
                }
            }],
        ];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'type', 'label' => 'Type', 'type' => 'badge'],
            ['key' => 'parent', 'label' => 'Parent', 'type' => 'muted'],
            ['key' => 'properties_count', 'label' => 'Properties', 'type' => 'number'],
            ['key' => 'is_featured', 'label' => 'Featured', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return [
            'name' => $model->name,
            'type' => $model->type->label(),
            'parent' => $model->parent?->name,
            'properties_count' => $model->properties_count,
            'is_featured' => $model->is_featured,
        ];
    }

    protected function searchable(): array
    {
        return ['name', 'slug'];
    }

    protected function filters(): array
    {
        return [['name' => 'type', 'label' => 'Type', 'options' => LocationType::options()]];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->with('parent')->withCount('properties')->orderBy('sort_order')->orderBy('name');
    }

    protected function canDelete(Model $model): bool
    {
        return ! $model->properties()->exists() && ! $model->children()->exists();
    }
}
