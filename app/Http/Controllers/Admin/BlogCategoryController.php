<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\BlogCategory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<BlogCategory>
 */
class BlogCategoryController extends ResourceController
{
    protected function model(): string
    {
        return BlogCategory::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.blog-categories';
    }

    protected function labels(): array
    {
        return ['title' => 'Blog categories', 'singular' => 'Category'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Category',
            'fields' => [
                Field::text('name', 'Name')->required()->max(100),
                SlugField::make('blog_categories', $model),
                Field::textarea('description', 'Description')->max(1000),
            ],
        ]];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'posts_count', 'label' => 'Articles', 'type' => 'number'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['name' => $model->name, 'posts_count' => $model->posts_count];
    }

    protected function searchable(): array
    {
        return ['name'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->withCount('posts')->orderBy('name');
    }
}
