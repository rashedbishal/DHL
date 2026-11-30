<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\PropertyType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<PropertyType>
 */
class PropertyTypeController extends ResourceController
{
    protected function model(): string
    {
        return PropertyType::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.property-types';
    }

    protected function labels(): array
    {
        return ['title' => 'Property types', 'singular' => 'Property type', 'description' => 'Categories such as apartments, villas, commercial and land. Each has its own public listing page.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Property type',
            'fields' => [
                Field::text('name', 'Name')->required()->max(100),
                SlugField::make('property_types', $model),
                Field::textarea('description', 'Description')->max(2000)->help('Shown on the category page and used for its meta description.'),
                Field::image('image_id', 'Image'),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'slug', 'label' => 'Slug', 'type' => 'muted'],
            ['key' => 'properties_count', 'label' => 'Properties', 'type' => 'number'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['name' => $model->name, 'slug' => $model->slug, 'properties_count' => $model->properties_count];
    }

    protected function searchable(): array
    {
        return ['name', 'slug'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->withCount('properties')->orderBy('sort_order')->orderBy('name');
    }

    protected function canDelete(Model $model): bool
    {
        return ! $model->properties()->exists();
    }
}
