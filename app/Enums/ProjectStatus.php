<?php

namespace App\Enums;

enum ProjectStatus: string
{
    use HasOptions;

    case Upcoming = 'upcoming';
    case UnderConstruction = 'under_construction';
    case ReadyToMove = 'ready_to_move';
    case Completed = 'completed';

    /**
     * Human readable label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Upcoming => 'Upcoming',
            self::UnderConstruction => 'Under Construction',
            self::ReadyToMove => 'Ready to Move',
            self::Completed => 'Completed',
        };
    }
}
