<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Cms\Icons;
use App\Models\Service;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<Service>
 */
class ServiceController extends ResourceController
{
    protected function model(): string
    {
        return Service::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.services';
    }

    protected function labels(): array
    {
        return ['title' => 'Services', 'singular' => 'Service', 'description' => 'Services you offer. Each published service gets its own page.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [
            [
                'title' => 'Content',
                'fields' => [
                    Field::text('title', 'Title')->required()->max(150),
                    SlugField::make('services', $model),
                    Field::textarea('summary', 'Summary')->max(500)->help('Shown on service cards.'),
                    Field::markdown('description', 'Full description'),
                ],
            ],
            [
                'title' => 'Display',
                'fields' => [
                    Field::select('icon', 'Icon', Icons::OPTIONS),
                    Field::image('image_id', 'Image'),
                    Field::boolean('is_published', 'Published')->default(true),
                    Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
                ],
            ],
        ];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'image', 'label' => '', 'type' => 'image'],
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
            ['key' => 'sort_order', 'label' => 'Order', 'type' => 'number'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['image' => $model->image?->toPayload(), 'title' => $model->title, 'is_published' => $model->is_published, 'sort_order' => $model->sort_order];
    }

    protected function searchable(): array
    {
        return ['title'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->with('image')->orderBy('sort_order')->orderBy('id');
    }
}
