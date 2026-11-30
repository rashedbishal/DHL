<?php

namespace App\Cms;

use App\Models\Amenity;
use App\Models\BlogCategory;
use App\Models\Gallery;
use App\Models\Location;
use App\Models\Project;
use App\Models\PropertyType;
use InvalidArgumentException;

/**
 * Dynamic option lists for select / checkbox fields, backed by CMS tables.
 */
class OptionSources
{
    /**
     * Source name => backing table (used for `exists` validation).
     *
     * @var array<string, string>
     */
    public const TABLES = [
        'galleries' => 'galleries',
        'property_types' => 'property_types',
        'locations' => 'locations',
        'blog_categories' => 'blog_categories',
        'amenities' => 'amenities',
        'projects' => 'projects',
    ];

    public static function table(string $source): string
    {
        return self::TABLES[$source] ?? throw new InvalidArgumentException("Unknown option source [{$source}].");
    }

    /**
     * @param  array<int, string>  $sources
     * @return array<string, array<int, array{value: int, label: string}>>
     */
    public static function resolve(array $sources): array
    {
        return collect(array_unique($sources))
            ->mapWithKeys(fn (string $source): array => [$source => self::options($source)])
            ->all();
    }

    /**
     * @return array<int, array{value: int, label: string}>
     */
    public static function options(string $source): array
    {
        $pairs = match ($source) {
            'galleries' => Gallery::query()->orderBy('title')->pluck('title', 'id'),
            'property_types' => PropertyType::query()->orderBy('sort_order')->orderBy('name')->pluck('name', 'id'),
            'blog_categories' => BlogCategory::query()->orderBy('name')->pluck('name', 'id'),
            'amenities' => Amenity::query()->orderBy('sort_order')->orderBy('name')->pluck('name', 'id'),
            'projects' => Project::query()->orderBy('title')->pluck('title', 'id'),
            'locations' => Location::query()->with('parent.parent')->orderBy('name')->get()
                ->mapWithKeys(fn (Location $location): array => [$location->id => $location->fullName()])
                ->sort(),
            default => throw new InvalidArgumentException("Unknown option source [{$source}]."),
        };

        return $pairs->map(fn (string $label, int $id): array => ['value' => $id, 'label' => $label])->values()->all();
    }

    /**
     * Collect the option sources referenced by a list of fields (recursively).
     *
     * @param  array<int, Field>  $fields
     * @return array<int, string>
     */
    public static function referencedBy(array $fields): array
    {
        return collect($fields)
            ->flatMap(fn (Field $field): array => array_filter([$field->source, ...self::referencedBy($field->fields)]))
            ->unique()
            ->values()
            ->all();
    }
}
