<?php

namespace App\Enums;

enum LocationType: string
{
    use HasOptions;

    case Country = 'country';
    case City = 'city';
    case Area = 'area';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Country => 'Country',
            self::City => 'City',
            self::Area => 'Area',
        };
    }
}
