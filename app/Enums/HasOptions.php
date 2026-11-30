<?php

namespace App\Enums;

trait HasOptions
{
    /**
     * Value/label pairs for select inputs.
     *
     * @return array<int, array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $case): array => ['value' => $case->value, 'label' => $case->label()],
            self::cases(),
        );
    }

    /**
     * Backing value => label map.
     *
     * @return array<string, string>
     */
    public static function labels(): array
    {
        return array_column(self::options(), 'label', 'value');
    }

    /**
     * All backing values.
     *
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
