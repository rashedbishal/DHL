<?php

namespace App\Support;

use App\Services\FieldLimits;

/**
 * Field definitions for the generic admin form (admin/resource/form). Validation
 * stays in each controller; these only describe what to draw.
 */
class Field
{
    /**
     * @return array<int|string, mixed>
     */
    public static function make(string $type, string $name, string $label, ?string $limit = null, bool $required = false, mixed ...$extra): array
    {
        return array_filter([
            'type' => $type,
            'name' => $name,
            'label' => $label,
            'max' => $limit ? FieldLimits::get($limit) : null,
            'required' => $required,
            ...$extra,
        ], fn (mixed $value): bool => $value !== null);
    }

    /**
     * @return array<int|string, mixed>
     */
    public static function image(string $name, string $label, string $spec, int $maxKb, ?string $current = null, bool $required = false, string $accept = 'image/jpeg,image/png,image/webp'): array
    {
        return self::make('image', $name, $label, required: $required, spec: $spec, max_kb: $maxKb, current: $current, accept: $accept);
    }

    /**
     * @param  iterable<int|string, string>  $options  value => label
     * @return array<int|string, mixed>
     */
    public static function select(string $name, string $label, iterable $options, bool $required = false): array
    {
        $list = [];

        foreach ($options as $value => $text) {
            $list[] = ['value' => $value, 'label' => $text];
        }

        return self::make('select', $name, $label, required: $required, options: $list);
    }
}
