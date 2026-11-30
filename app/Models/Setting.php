<?php

namespace App\Models;

use App\Models\Concerns\TracksMediaUsage;
use App\Support\Settings\SettingsRegistry;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property string $key
 * @property mixed $value
 */
#[Fillable(['key', 'value'])]
class Setting extends Model
{
    use TracksMediaUsage;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'value' => 'json',
        ];
    }

    public function mediaReferences(): array
    {
        return SettingsRegistry::isMediaField($this->key) ? [$this->key => $this->value] : [];
    }
}
