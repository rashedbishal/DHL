<?php

namespace App\Enums;

enum ListingType: string
{
    use HasOptions;

    case Sale = 'sale';
    case Rent = 'rent';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Sale => 'For Sale',
            self::Rent => 'For Rent',
        };
    }
}
