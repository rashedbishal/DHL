<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Enums\VideoSource;
use App\Models\Video;
use App\Support\VideoEmbed;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<Video>
 */
class VideoController extends ResourceController
{
    protected function model(): string
    {
        return Video::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.videos';
    }

    protected function labels(): array
    {
        return ['title' => 'Videos', 'singular' => 'Video', 'description' => 'YouTube, Vimeo or uploaded videos shown by Video sections.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Video',
            'fields' => [
                Field::text('title', 'Title')->required()->max(150),
                Field::textarea('description', 'Description')->max(2000),
                Field::select('source', 'Source', VideoSource::labels())->required()->default('youtube'),
                Field::url('external_url', 'YouTube / Vimeo URL')->absolute(),
                Field::video('media_id', 'Uploaded video'),
                Field::image('thumbnail_id', 'Thumbnail')->help('Required for the video to appear in search results (VideoObject structured data).'),
                Field::number('duration_seconds', 'Duration (seconds)')->between(1, 86400),
                Field::date('recorded_at', 'Upload / recording date'),
                Field::boolean('is_published', 'Published')->default(true),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function extraRules(?Model $model): array
    {
        return [
            'external_url' => ['required_unless:source,upload', function (string $attribute, mixed $value, Closure $fail): void {
                if ($value && request('source') !== 'upload' && VideoEmbed::parse((string) $value) === null) {
                    $fail('Enter a valid YouTube or Vimeo video URL.');
                }
            }],
            'media_id' => ['required_if:source,upload'],
        ];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'thumbnail', 'label' => '', 'type' => 'image'],
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'source', 'label' => 'Source', 'type' => 'badge'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['thumbnail' => $model->thumbnail?->toPayload(), 'title' => $model->title, 'source' => $model->source->label(), 'is_published' => $model->is_published];
    }

    protected function searchable(): array
    {
        return ['title'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->with('thumbnail')->orderBy('sort_order')->orderByDesc('id');
    }
}
