<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $property_id
 * @property string $label
 * @property string $value
 * @property int $sort_order
 */
#[Fillable(['label', 'value', 'sort_order'])]
class PropertySpecification extends Model
{
    public $timestamps = false;
}
