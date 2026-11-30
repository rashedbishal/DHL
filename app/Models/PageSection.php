<?php

namespace App\Models;

use App\Cms\SectionRegistry;
use App\Models\Concerns\TracksMediaUsage;
use Database\Factories\PageSectionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $page_id
 * @property string $type
 * @property string|null $name
 * @property array<string, mixed> $data
 * @property bool $is_enabled
 * @property int $sort_order
 */
#[Fillable(['type', 'name', 'data', 'is_enabled', 'sort_order'])]
class PageSection extends Model
{
    /** @use HasFactory<PageSectionFactory> */
    use HasFactory, TracksMediaUsage;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'data' => 'array',
            'is_enabled' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Page, $this>
     */
    public function page(): BelongsTo
    {
        return $this->belongsTo(Page::class);
    }

    public function mediaReferences(): array
    {
        return ['data' => app(SectionRegistry::class)->mediaIds($this->type, $this->data ?? [])];
    }
}
