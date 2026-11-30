<?php

namespace App\Models\Concerns;

use App\Models\SeoMeta;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphOne;

/**
 * @mixin Model
 */
trait HasSeo
{
    public static function bootHasSeo(): void
    {
        static::deleting(function (Model $model): void {
            /** @var Model&self $model */
            $model->seo()->first()?->delete();
        });
    }

    /**
     * @return MorphOne<SeoMeta, $this>
     */
    public function seo(): MorphOne
    {
        return $this->morphOne(SeoMeta::class, 'seoable');
    }

    /**
     * Create or update the SEO metadata for this model.
     *
     * @param  array<string, mixed>|null  $attributes
     */
    public function saveSeo(?array $attributes): void
    {
        if ($attributes === null) {
            return;
        }

        /** @var SeoMeta $seo */
        $seo = $this->seo()->firstOrNew();
        $seo->fill($attributes);
        $seo->seoable()->associate($this);
        $seo->save();
        $seo->syncMediaUsage();
    }
}
