<?php

namespace App\Enums;

enum PricePeriod: string
{
    use HasOptions;

    case Month = 'month';
    case Year = 'year';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Month => 'per month',
            self::Year => 'per year',
        };
    }
}
