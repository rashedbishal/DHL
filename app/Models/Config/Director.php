<?php

namespace App\Models\Config;

use Illuminate\Database\Eloquent\Model;

/**
 * @property string $name
 * @property string $position
 * @property string|null $image
 * @property int $sort_order
 */
class Director extends Model
{
    protected $fillable = [
        'name', 'position', 'image', 'bio', 'full_bio', 'education', 'experience',
        'achievements', 'email', 'phone', 'linkedin', 'sort_order',
    ];

    public function imageUrl(): ?string
    {
        return $this->image ? asset('storage/directors/'.$this->image) : null;
    }
}
