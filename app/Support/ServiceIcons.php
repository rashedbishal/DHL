<?php

namespace App\Support;

/** Icons offered for a service or a company value; the keys match resources/js/components/site/icon.tsx. */
class ServiceIcons
{
    public const OPTIONS = [
        'home' => 'House', 'building' => 'Building', 'key' => 'Key', 'landmark' => 'Landmark',
        'hammer' => 'Hammer', 'ruler' => 'Ruler', 'paint' => 'Paint roller', 'handshake' => 'Handshake',
        'briefcase' => 'Briefcase', 'chart' => 'Chart', 'shield' => 'Shield', 'sparkles' => 'Sparkles',
        'trees' => 'Trees', 'sofa' => 'Sofa', 'map' => 'Map pin', 'compass' => 'Compass',
        'file' => 'Document', 'calculator' => 'Calculator', 'gem' => 'Gem', 'users' => 'People',
        'lock' => 'Lock', 'phone' => 'Phone', 'award' => 'Award', 'eye' => 'Eye',
        'heart' => 'Heart', 'clock' => 'Clock',
    ];

    /** The icons of the three company values until staff choose others. */
    private const VALUES = ['award', 'eye', 'handshake'];

    /**
     * @param  array<int, array<string, mixed>>  $values
     * @return array<int, array<string, mixed>>
     */
    public static function forValues(array $values): array
    {
        return array_map(
            fn (array $value, int $index): array => [...$value, 'icon' => ($value['icon'] ?? null) ?: (self::VALUES[$index] ?? 'sparkles')],
            $values,
            array_keys($values),
        );
    }
}
