<?php

namespace App\Enums;

enum InquiryType: string
{
    use HasOptions;

    case General = 'general';
    case Property = 'property';
    case Viewing = 'viewing';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::General => 'General Enquiry',
            self::Property => 'Property Enquiry',
            self::Viewing => 'Viewing Request',
        };
    }
}
