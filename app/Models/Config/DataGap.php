<?php

namespace App\Models\Config;

use App\Models\Properties\Project;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Something the client still has to confirm or supply, and what the site assumes until then.
 * Shown in the admin only.
 *
 * @property int $id
 * @property string $topic
 * @property int|null $project_id
 * @property string|null $assumption
 * @property string $needed
 * @property string|null $answer
 * @property CarbonInterface|null $resolved_at
 * @property-read Project|null $project
 */
class DataGap extends Model
{
    protected $fillable = ['topic', 'project_id', 'assumption', 'needed', 'answer', 'resolved_at'];

    protected function casts(): array
    {
        return ['resolved_at' => 'datetime'];
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /** @param Builder<self> $query */
    public function scopeOpen(Builder $query): void
    {
        $query->whereNull('resolved_at');
    }
}
