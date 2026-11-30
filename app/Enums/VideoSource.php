<?php

namespace App\Enums;

enum VideoSource: string
{
    use HasOptions;

    case Youtube = 'youtube';
    case Vimeo = 'vimeo';
    case Upload = 'upload';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Youtube => 'YouTube',
            self::Vimeo => 'Vimeo',
            self::Upload => 'Uploaded file',
        };
    }
}
