<?php

namespace App\Models;

use Database\Factories\MenuFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $name
 * @property string $location
 */
#[Fillable(['name', 'location'])]
class Menu extends Model
{
    /** @use HasFactory<MenuFactory> */
    use HasFactory;

    /**
     * Supported menu locations rendered by the public layout.
     *
     * @var array<string, string>
     */
    public const LOCATIONS = [
        'header' => 'Header navigation',
        'footer_primary' => 'Footer column 1',
        'footer_secondary' => 'Footer column 2',
        'footer_legal' => 'Footer legal links',
    ];

    /**
     * @return HasMany<MenuItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(MenuItem::class)->orderBy('sort_order');
    }
}
