<?php

namespace App\Enums;

enum PropertyStatus: string
{
    use HasOptions;

    case Available = 'available';
    case UnderOffer = 'under_offer';
    case Sold = 'sold';
    case Rented = 'rented';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Available => 'Available',
            self::UnderOffer => 'Under Offer',
            self::Sold => 'Sold',
            self::Rented => 'Rented',
        };
    }
}
