<?php

namespace App\Enums;

enum MediaType: string
{
    use HasOptions;

    case Image = 'image';
    case Video = 'video';
    case Document = 'document';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Image => 'Image',
            self::Video => 'Video',
            self::Document => 'Document',
        };
    }
}
