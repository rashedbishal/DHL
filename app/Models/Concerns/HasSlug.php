<?php

namespace App\Models\Concerns;

use App\Models\Redirect;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Generates unique slugs and records a permanent redirect whenever the slug of a
 * publicly routable model changes, so previously indexed URLs keep working.
 *
 * @mixin Model
 */
trait HasSlug
{
    public static function bootHasSlug(): void
    {
        static::saving(function (Model $model): void {
            /** @var Model&self $model */
            $source = $model->slug ?: $model->getAttribute($model->slugSourceAttribute());
            $model->slug = $model->uniqueSlug((string) $source);
        });

        static::updated(function (Model $model): void {
            /** @var Model&self $model */
            if (! $model->wasChanged('slug')) {
                return;
            }

            $oldPath = $model->publicPath((string) $model->getOriginal('slug'));
            $newPath = $model->publicPath();

            if ($oldPath !== null && $newPath !== null) {
                Redirect::point($oldPath, $newPath);
            }
        });
    }

    /**
     * The attribute a slug is generated from.
     */
    public function slugSourceAttribute(): string
    {
        return 'title';
    }

    /**
     * Relative public URL path for this model, or null when it has no public page.
     */
    public function publicPath(?string $slug = null): ?string
    {
        return null;
    }

    /**
     * Build a slug that is unique within this model's table.
     */
    public function uniqueSlug(string $value): string
    {
        $base = Str::limit(Str::slug($value), 180, '') ?: Str::lower(Str::random(8));
        $slug = $base;
        $suffix = 2;

        while (static::query()
            ->where('slug', $slug)
            ->when($this->exists, fn ($query) => $query->whereKeyNot($this->getKey()))
            ->exists()) {
            $slug = $base.'-'.$suffix++;
        }

        return $slug;
    }
}
