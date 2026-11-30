<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\Post;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

/**
 * @extends ResourceController<Post>
 */
class PostController extends ResourceController
{
    public function __construct(private Request $request) {}

    protected function model(): string
    {
        return Post::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.posts';
    }

    protected function labels(): array
    {
        return ['title' => 'Blog', 'singular' => 'Article'];
    }

    protected function formGroups(?Model $model): array
    {
        return [
            [
                'title' => 'Article',
                'fields' => [
                    Field::text('title', 'Title')->required()->max(200),
                    SlugField::make('posts', $model),
                    Field::textarea('excerpt', 'Excerpt')->max(500)->help('Short summary for article cards. Generated from the body when empty.'),
                    Field::markdown('body', 'Body')->required()->max(100000)->help('Use ## for section headings. The article title is the page heading.'),
                ],
            ],
            [
                'title' => 'Publishing',
                'fields' => [
                    Field::select('blog_category_id', 'Category')->source('blog_categories'),
                    Field::image('cover_image_id', 'Cover image'),
                    Field::boolean('is_published', 'Published'),
                    Field::datetime('published_at', 'Publish date')->help('Leave empty to use the moment it is first published. Future dates schedule the article.'),
                ],
            ],
        ];
    }

    protected function persist(Model $model, array $values): void
    {
        if (! $model->exists) {
            $model->author_id = $this->request->user()?->id;
        }

        parent::persist($model, $values);
    }

    protected function columns(): array
    {
        return [
            ['key' => 'cover', 'label' => '', 'type' => 'image'],
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'category', 'label' => 'Category', 'type' => 'badge'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
            ['key' => 'published_at', 'label' => 'Date', 'type' => 'muted'],
        ];
    }

    protected function row(Model $model): array
    {
        return [
            'cover' => $model->coverImage?->toPayload(),
            'title' => $model->title,
            'category' => $model->category?->name,
            'is_published' => $model->is_published,
            'published_at' => $model->published_at?->format('j M Y'),
        ];
    }

    protected function searchable(): array
    {
        return ['title', 'excerpt'];
    }

    protected function filters(): array
    {
        return [['name' => 'is_published', 'label' => 'Status', 'options' => [['value' => '1', 'label' => 'Published'], ['value' => '0', 'label' => 'Draft']]]];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->with(['coverImage', 'category'])->latest('id');
    }
}
