<?php

namespace App\Models\Visual;

use App\Models\Properties\Project;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

/**
 * One floor or apartment drawing of a project.
 *
 * @property int $id
 * @property int $project_id
 * @property string $title
 * @property string|null $unit_type
 * @property string|null $floor_range
 * @property string|null $size
 * @property string|null $bedroom
 * @property string|null $bathroom
 * @property int $sort_order
 * @property string $image
 * @property int $width
 * @property int $height
 * @property string|null $pdf
 * @property array<int, array{label: string, size: string|null, plan_id: int|null, points: array<int, array{0: float, 1: float}>}>|null $areas
 */
class FloorPlan extends Model
{
    public const FOLDER = 'properties/floorPlans';

    protected $fillable = ['title', 'unit_type', 'floor_range', 'size', 'bedroom', 'bathroom', 'sort_order', 'areas'];

    protected function casts(): array
    {
        return ['areas' => 'array'];
    }

    /** @return BelongsTo<Project, $this> */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function imageUrl(): string
    {
        return asset('storage/'.self::FOLDER.'/'.$this->image);
    }

    public function pdfUrl(): ?string
    {
        return $this->pdf ? asset('storage/'.self::FOLDER.'/'.$this->pdf) : null;
    }

    /**
     * The areas, dropping links to plans that are not in the list (deleted since).
     *
     * @param  array<int, int|string>  $planIds
     * @return array<int, array{label: string, size: string|null, plan_id: int|null, points: array<int, array{0: float, 1: float}>}>
     */
    public function areasLinkedTo(array $planIds): array
    {
        return array_map(fn (array $area): array => [
            ...$area,
            'plan_id' => in_array($area['plan_id'], $planIds, true) ? $area['plan_id'] : null,
        ], $this->areas ?? []);
    }

    public function deleteFiles(): void
    {
        foreach (array_filter([$this->image, $this->pdf]) as $file) {
            Storage::disk('public')->delete(self::FOLDER.'/'.$file);
        }
    }
}
