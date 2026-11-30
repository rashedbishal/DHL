<?php

namespace App\Models;

use App\Models\Concerns\TracksMediaUsage;
use Database\Factories\TeamMemberFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string $name
 * @property string $position
 * @property string|null $bio
 * @property int|null $photo_id
 * @property string|null $email
 * @property string|null $phone
 * @property string|null $linkedin_url
 * @property bool $is_published
 * @property int $sort_order
 * @property-read Media|null $photo
 */
#[Fillable(['name', 'position', 'bio', 'photo_id', 'email', 'phone', 'linkedin_url', 'is_published', 'sort_order'])]
class TeamMember extends Model
{
    /** @use HasFactory<TeamMemberFactory> */
    use HasFactory, TracksMediaUsage;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['is_published' => 'boolean'];
    }

    /**
     * @param  Builder<TeamMember>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('is_published', true)->orderBy('sort_order')->orderBy('id');
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function photo(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'photo_id');
    }

    public function mediaReferences(): array
    {
        return ['photo' => $this->photo_id];
    }
}
