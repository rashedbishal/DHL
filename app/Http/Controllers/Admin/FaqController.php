<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\Faq;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<Faq>
 */
class FaqController extends ResourceController
{
    protected function model(): string
    {
        return Faq::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.faqs';
    }

    protected function labels(): array
    {
        return ['title' => 'FAQ', 'singular' => 'Question', 'description' => 'Questions shown by FAQ sections. Use categories to show different sets on different pages.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Question',
            'fields' => [
                Field::text('question', 'Question')->required()->max(255),
                Field::markdown('answer', 'Answer')->required()->max(5000),
                Field::text('category', 'Category')->max(100),
                Field::boolean('is_published', 'Published')->default(true),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'question', 'label' => 'Question'],
            ['key' => 'category', 'label' => 'Category', 'type' => 'badge'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['question' => $model->question, 'category' => $model->category, 'is_published' => $model->is_published];
    }

    protected function searchable(): array
    {
        return ['question', 'answer', 'category'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->orderBy('sort_order')->orderBy('id');
    }
}
