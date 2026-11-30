<?php

namespace App\Enums;

enum AreaUnit: string
{
    use HasOptions;

    case SquareFeet = 'sqft';
    case SquareMeters = 'sqm';
    case Katha = 'katha';
    case Decimal = 'decimal';
    case Acre = 'acre';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::SquareFeet => 'sq ft',
            self::SquareMeters => 'sq m',
            self::Katha => 'katha',
            self::Decimal => 'decimal',
            self::Acre => 'acre',
        };
    }
}
