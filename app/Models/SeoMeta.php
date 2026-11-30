<?php

namespace App\Models;

use App\Models\Concerns\TracksMediaUsage;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * @property int $id
 * @property string $seoable_type
 * @property int $seoable_id
 * @property string|null $meta_title
 * @property string|null $meta_description
 * @property string|null $meta_keywords
 * @property string|null $canonical_url
 * @property bool $robots_index
 * @property bool $robots_follow
 * @property string|null $og_title
 * @property string|null $og_description
 * @property int|null $og_image_id
 */
#[Fillable(['meta_title', 'meta_description', 'meta_keywords', 'canonical_url', 'robots_index', 'robots_follow', 'og_title', 'og_description', 'og_image_id'])]
class SeoMeta extends Model
{
    use TracksMediaUsage;

    protected $table = 'seo_meta';

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'robots_index' => 'boolean',
            'robots_follow' => 'boolean',
        ];
    }

    /**
     * @return MorphTo<Model, $this>
     */
    public function seoable(): MorphTo
    {
        return $this->morphTo();
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function ogImage(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'og_image_id');
    }

    public function mediaReferences(): array
    {
        return ['og_image' => $this->og_image_id];
    }

    /**
     * Form representation used by the admin SEO panel.
     *
     * @return array<string, mixed>
     */
    public static function formData(?self $seo): array
    {
        return [
            'meta_title' => $seo?->meta_title,
            'meta_description' => $seo?->meta_description,
            'meta_keywords' => $seo?->meta_keywords,
            'canonical_url' => $seo?->canonical_url,
            'robots_index' => $seo->robots_index ?? true,
            'robots_follow' => $seo->robots_follow ?? true,
            'og_title' => $seo?->og_title,
            'og_description' => $seo?->og_description,
            'og_image_id' => $seo?->og_image_id,
        ];
    }
}
