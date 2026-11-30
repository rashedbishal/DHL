<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\Gallery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * @extends ResourceController<Gallery>
 */
class GalleryController extends ResourceController
{
    protected function model(): string
    {
        return Gallery::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.galleries';
    }

    protected function labels(): array
    {
        return ['title' => 'Galleries', 'singular' => 'Gallery', 'description' => 'Image collections that can be placed on any page with a Gallery section.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [
            [
                'title' => 'Gallery',
                'fields' => [
                    Field::text('title', 'Title')->required()->max(150),
                    SlugField::make('galleries', $model),
                    Field::textarea('description', 'Description')->max(1000),
                    Field::boolean('is_published', 'Published')->default(true),
                    Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
                ],
            ],
            [
                'title' => 'Images',
                'fields' => [
                    Field::repeater('items', 'Images', [
                        Field::image('media_id', 'Image')->required(),
                        Field::text('caption', 'Caption')->max(255),
                    ])->maxItems(120),
                ],
            ],
        ];
    }

    protected function formValues(Model $model): array
    {
        return [
            ...parent::formValues($model),
            'items' => DB::table('gallery_items')
                ->where('gallery_id', $model->getKey())
                ->orderBy('sort_order')
                ->get(['media_id', 'caption'])
                ->map(fn (object $item): array => ['media_id' => (int) $item->media_id, 'caption' => $item->caption])
                ->all(),
        ];
    }

    protected function valueFor(Model $model, Field $field): mixed
    {
        return $field->name === 'items' ? [] : parent::valueFor($model, $field);
    }

    protected function persist(Model $model, array $values): void
    {
        parent::persist($model, $values);

        $model->images()->sync(collect((array) $values['items'])
            ->unique('media_id')
            ->values()
            ->mapWithKeys(fn (array $item, int $index): array => [$item['media_id'] => ['caption' => $item['caption'], 'sort_order' => $index]])
            ->all());
    }

    protected function findModel(string $id): Model
    {
        return Gallery::query()->findOrFail($id);
    }

    protected function columns(): array
    {
        return [
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'images_count', 'label' => 'Images', 'type' => 'number'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['title' => $model->title, 'images_count' => $model->images_count, 'is_published' => $model->is_published];
    }

    protected function searchable(): array
    {
        return ['title'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->withCount('images')->orderBy('sort_order')->orderBy('id');
    }
}
