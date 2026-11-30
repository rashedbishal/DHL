<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\Testimonial;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<Testimonial>
 */
class TestimonialController extends ResourceController
{
    protected function model(): string
    {
        return Testimonial::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.testimonials';
    }

    protected function labels(): array
    {
        return ['title' => 'Testimonials', 'singular' => 'Testimonial', 'description' => 'Only publish genuine testimonials you have permission to use.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Testimonial',
            'fields' => [
                Field::textarea('quote', 'Quote')->required()->max(1500),
                Field::text('author_name', 'Client name')->required()->max(120),
                Field::text('author_title', 'Client description')->max(150)->help('E.g. "Purchased a villa in Gulshan".'),
                Field::image('photo_id', 'Photo'),
                Field::boolean('is_published', 'Published')->default(true),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'author_name', 'label' => 'Client'],
            ['key' => 'quote', 'label' => 'Quote', 'type' => 'muted'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['author_name' => $model->author_name, 'quote' => str($model->quote)->limit(90)->toString(), 'is_published' => $model->is_published];
    }

    protected function searchable(): array
    {
        return ['author_name', 'quote'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->orderBy('sort_order')->orderByDesc('id');
    }
}
