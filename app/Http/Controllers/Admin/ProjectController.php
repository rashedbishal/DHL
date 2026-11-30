<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Enums\ProjectStatus;
use App\Models\Project;
use App\Support\Settings\SettingsRepository;
use App\Support\VideoEmbed;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<Project>
 */
class ProjectController extends ResourceController
{
    public function __construct(private SettingsRepository $settings) {}

    protected function model(): string
    {
        return Project::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.projects';
    }

    protected function labels(): array
    {
        return ['title' => 'Projects', 'singular' => 'Project', 'description' => 'Developments and projects. Properties can be linked to a project.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [
            [
                'title' => 'Project',
                'fields' => [
                    Field::text('title', 'Title')->required()->max(200),
                    SlugField::make('projects', $model),
                    Field::text('tagline', 'Tagline')->max(200),
                    Field::textarea('short_description', 'Short description')->max(500),
                    Field::markdown('description', 'Full description'),
                    Field::text('developer', 'Developer')->max(150),
                    Field::select('status', 'Status', ProjectStatus::labels())->required()->default('under_construction'),
                ],
            ],
            [
                'title' => 'Location & figures',
                'fields' => [
                    Field::select('location_id', 'Location')->source('locations'),
                    Field::text('address', 'Address')->max(255),
                    Field::number('latitude', 'Latitude')->between(-90, 90),
                    Field::number('longitude', 'Longitude')->between(-180, 180),
                    Field::number('starting_price', 'Starting price')->between(0, 999999999999),
                    Field::text('currency', 'Currency')->required()->max(3)->default($this->settings->get('default_currency', 'USD'))->withRules(['size:3', 'alpha']),
                    Field::date('completion_date', 'Completion date'),
                    Field::number('total_units', 'Total units')->between(1, 100000),
                ],
            ],
            [
                'title' => 'Media',
                'fields' => [
                    Field::image('cover_image_id', 'Cover image'),
                    Field::images('images', 'Gallery'),
                    Field::document('brochure_id', 'Brochure (PDF)'),
                    Field::url('video_url', 'YouTube / Vimeo URL')->absolute(),
                ],
            ],
            [
                'title' => 'Visibility',
                'fields' => [
                    Field::boolean('is_published', 'Published'),
                    Field::boolean('is_featured', 'Featured'),
                    Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
                ],
            ],
        ];
    }

    protected function extraRules(?Model $model): array
    {
        return [
            'video_url' => [function (string $attribute, mixed $value, Closure $fail): void {
                if ($value && VideoEmbed::parse((string) $value) === null) {
                    $fail('Enter a valid YouTube or Vimeo video URL.');
                }
            }],
        ];
    }

    protected function formValues(Model $model): array
    {
        return [...parent::formValues($model), 'images' => $model->images()->pluck('media.id')->all()];
    }

    protected function valueFor(Model $model, Field $field): mixed
    {
        return $field->name === 'images' ? [] : parent::valueFor($model, $field);
    }

    protected function persist(Model $model, array $values): void
    {
        $values['currency'] = strtoupper((string) $values['currency']);
        parent::persist($model, $values);

        $model->images()->sync(collect((array) $values['images'])->unique()->values()
            ->mapWithKeys(fn (int $id, int $index): array => [$id => ['sort_order' => $index]])->all());
    }

    protected function columns(): array
    {
        return [
            ['key' => 'cover', 'label' => '', 'type' => 'image'],
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'status', 'label' => 'Status', 'type' => 'badge'],
            ['key' => 'location', 'label' => 'Location', 'type' => 'muted'],
            ['key' => 'is_featured', 'label' => 'Featured', 'type' => 'boolean'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return [
            'cover' => $model->coverImage?->toPayload(),
            'title' => $model->title,
            'status' => $model->status->label(),
            'location' => $model->location?->name,
            'is_featured' => $model->is_featured,
            'is_published' => $model->is_published,
        ];
    }

    protected function searchable(): array
    {
        return ['title', 'developer', 'address'];
    }

    protected function filters(): array
    {
        return [['name' => 'status', 'label' => 'Status', 'options' => ProjectStatus::options()]];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->with(['coverImage', 'location'])->orderBy('sort_order')->latest('id');
    }
}
