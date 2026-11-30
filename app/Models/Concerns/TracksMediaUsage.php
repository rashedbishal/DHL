<?php

namespace App\Models\Concerns;

use App\Models\MediaUsage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * Records which media items a model references so the media library can refuse
 * to delete files that are still in use anywhere on the site.
 *
 * @mixin Model
 */
trait TracksMediaUsage
{
    public static function bootTracksMediaUsage(): void
    {
        static::deleting(function (Model $model): void {
            MediaUsage::query()
                ->where('usable_type', $model->getMorphClass())
                ->where('usable_id', $model->getKey())
                ->delete();
        });
    }

    /**
     * Media ids referenced by this model, keyed by the field that references them.
     *
     * @return array<string, int|array<int, int|null>|null>
     */
    abstract public function mediaReferences(): array;

    /**
     * Rebuild the usage records for this model.
     */
    public function syncMediaUsage(): void
    {
        $rows = [];

        foreach ($this->mediaReferences() as $field => $ids) {
            foreach (array_unique(array_filter(Arr::wrap($ids))) as $id) {
                $rows[] = [
                    'media_id' => (int) $id,
                    'usable_type' => $this->getMorphClass(),
                    'usable_id' => $this->getKey(),
                    'field' => $field,
                ];
            }
        }

        DB::transaction(function () use ($rows): void {
            MediaUsage::query()
                ->where('usable_type', $this->getMorphClass())
                ->where('usable_id', $this->getKey())
                ->delete();

            if ($rows !== []) {
                MediaUsage::query()->insert($rows);
            }
        });
    }
}
