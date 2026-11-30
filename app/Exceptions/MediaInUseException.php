<?php

namespace App\Exceptions;

use RuntimeException;

class MediaInUseException extends RuntimeException
{
    public function __construct(public readonly int $usageCount)
    {
        parent::__construct("This file is used in {$usageCount} place(s) and cannot be deleted.");
    }
}
