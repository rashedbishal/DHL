<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Enums\AreaUnit;
use App\Enums\ListingType;
use App\Enums\PricePeriod;
use App\Enums\PropertyStatus;
use App\Models\Property;
use App\Models\PropertyFloorPlan;
use App\Models\PropertySpecification;
use App\Support\Format;
use App\Support\Settings\SettingsRepository;
use App\Support\VideoEmbed;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

/**
 * @extends ResourceController<Property>
 */
class PropertyController extends ResourceController
{
    public function __construct(private SettingsRepository $settings) {}

    protected function model(): string
    {
        return Property::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.properties';
    }

    protected function labels(): array
    {
        return ['title' => 'Properties', 'singular' => 'Property'];
    }

    protected function formGroups(?Model $model): array
    {
        $units = AreaUnit::labels();

        return [
            [
                'title' => 'Listing',
                'fields' => [
                    Field::text('title', 'Title')->required()->max(200),
                    SlugField::make('properties', $model),
                    Field::text('reference_code', 'Reference code')->max(40)->withRules([
                        Rule::unique('properties', 'reference_code')->ignore($model?->getKey()),
                    ]),
                    Field::select('listing_type', 'Listing type', ListingType::labels())->required()->default('sale'),
                    Field::select('status', 'Status', PropertyStatus::labels())->required()->default('available'),
                    Field::select('property_type_id', 'Property type')->source('property_types')->required(),
                    Field::select('project_id', 'Project')->source('projects'),
                ],
            ],
            [
                'title' => 'Price',
                'fields' => [
                    Field::number('price', 'Price')->between(0, 999999999999)->help('Leave empty to show "Price on request".'),
                    Field::text('currency', 'Currency')->required()->max(3)->default($this->settings->get('default_currency', 'USD'))->withRules(['size:3', 'alpha']),
                    Field::select('price_period', 'Rent period', PricePeriod::labels())->help('Only for rentals.'),
                ],
            ],
            [
                'title' => 'Location',
                'fields' => [
                    Field::select('location_id', 'Location')->source('locations')->required(),
                    Field::text('address', 'Address')->max(255),
                    Field::number('latitude', 'Latitude')->between(-90, 90),
                    Field::number('longitude', 'Longitude')->between(-180, 180),
                ],
            ],
            [
                'title' => 'Details',
                'fields' => [
                    Field::number('bedrooms', 'Bedrooms')->between(0, 99),
                    Field::number('bathrooms', 'Bathrooms')->between(0, 99),
                    Field::number('area', 'Floor area')->between(0, 99999999),
                    Field::select('area_unit', 'Area unit', $units)->required()->default($this->settings->get('default_area_unit', 'sqft')),
                    Field::number('land_area', 'Land size')->between(0, 99999999),
                    Field::select('land_area_unit', 'Land size unit', $units),
                    Field::number('year_built', 'Year built')->between(1800, 2100),
                ],
            ],
            [
                'title' => 'Description',
                'fields' => [
                    Field::textarea('short_description', 'Short description')->max(500)->help('Shown on cards and used as the default meta description.'),
                    Field::markdown('description', 'Full description'),
                ],
            ],
            [
                'title' => 'Media',
                'fields' => [
                    Field::image('thumbnail_id', 'Main image')->help('Used on cards and as the first gallery image.'),
                    Field::images('images', 'Gallery'),
                    Field::video('video_id', 'Uploaded video'),
                    Field::url('video_url', 'YouTube / Vimeo URL')->absolute(),
                    Field::repeater('floor_plans', 'Floor plans', [
                        Field::image('media_id', 'Plan image')->required(),
                        Field::text('title', 'Title')->required()->max(120),
                        Field::text('area_label', 'Area')->max(60),
                        Field::textarea('description', 'Notes')->max(500),
                    ])->maxItems(20),
                ],
            ],
            [
                'title' => 'Amenities & specifications',
                'fields' => [
                    Field::checkboxes('amenities', 'Amenities')->source('amenities'),
                    Field::repeater('specifications', 'Additional specifications', [
                        Field::text('label', 'Label')->required()->max(100),
                        Field::text('value', 'Value')->required()->max(255),
                    ])->maxItems(40)->help('E.g. "Facing: South", "Parking: 2 cars".'),
                ],
            ],
            [
                'title' => 'Visibility',
                'fields' => [
                    Field::boolean('is_published', 'Published'),
                    Field::boolean('is_featured', 'Featured'),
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
            'price_period' => ['prohibited_unless:listing_type,rent'],
        ];
    }

    protected function findModel(string $id): Model
    {
        return Property::query()->with(['images', 'floorPlans', 'specifications', 'amenities'])->findOrFail($id);
    }

    protected function formValues(Model $model): array
    {
        return [
            ...parent::formValues($model),
            'images' => $model->images->pluck('id')->all(),
            'amenities' => $model->amenities->pluck('id')->all(),
            'floor_plans' => $model->floorPlans->map(fn (PropertyFloorPlan $plan): array => $plan->only(['media_id', 'title', 'area_label', 'description']))->all(),
            'specifications' => $model->specifications->map(fn (PropertySpecification $spec): array => $spec->only(['label', 'value']))->all(),
        ];
    }

    protected function valueFor(Model $model, Field $field): mixed
    {
        return in_array($field->name, ['images', 'amenities', 'floor_plans', 'specifications'], true)
            ? []
            : parent::valueFor($model, $field);
    }

    protected function persist(Model $model, array $values): void
    {
        $values['currency'] = strtoupper((string) $values['currency']);
        parent::persist($model, $values);

        $model->images()->sync(collect((array) $values['images'])->unique()->values()
            ->mapWithKeys(fn (int $id, int $index): array => [$id => ['sort_order' => $index]])->all());

        $model->amenities()->sync((array) $values['amenities']);

        $model->floorPlans()->delete();
        $model->floorPlans()->createMany(collect((array) $values['floor_plans'])->values()
            ->map(fn (array $plan, int $index): array => [...$plan, 'sort_order' => $index])->all());

        $model->specifications()->delete();
        $model->specifications()->createMany(collect((array) $values['specifications'])->values()
            ->map(fn (array $spec, int $index): array => [...$spec, 'sort_order' => $index])->all());
    }

    protected function columns(): array
    {
        return [
            ['key' => 'thumbnail', 'label' => '', 'type' => 'image'],
            ['key' => 'title', 'label' => 'Title'],
            ['key' => 'listing_type', 'label' => 'Listing', 'type' => 'badge'],
            ['key' => 'status', 'label' => 'Status', 'type' => 'badge'],
            ['key' => 'price', 'label' => 'Price'],
            ['key' => 'location', 'label' => 'Location', 'type' => 'muted'],
            ['key' => 'is_featured', 'label' => 'Featured', 'type' => 'boolean'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return [
            'thumbnail' => $model->thumbnail?->toPayload(),
            'title' => $model->title,
            'listing_type' => $model->listing_type->label(),
            'status' => $model->status->label(),
            'price' => Format::price($model->price, $model->currency, $model->price_period) ?? 'On request',
            'location' => $model->location->name,
            'is_featured' => $model->is_featured,
            'is_published' => $model->is_published,
        ];
    }

    protected function searchable(): array
    {
        return ['title', 'reference_code', 'address'];
    }

    protected function filters(): array
    {
        return [
            ['name' => 'listing_type', 'label' => 'Listing', 'options' => ListingType::options()],
            ['name' => 'status', 'label' => 'Status', 'options' => PropertyStatus::options()],
            ['name' => 'is_published', 'label' => 'Visibility', 'options' => [['value' => '1', 'label' => 'Published'], ['value' => '0', 'label' => 'Draft']]],
        ];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->with(['thumbnail', 'location'])->latest('id');
    }
}
