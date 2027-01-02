<?php

namespace App\Support;

use App\Models\Properties\Project;
use Illuminate\Support\Str;

/** The card shape shared by the home page and the project lists. */
class ProjectCards
{
    public const WITH = ['projectType', 'location', 'image'];

    /** "Handover Project" → "handover": the list tab and its address. */
    public static function typeKey(?string $name): string
    {
        return Str::lower(Str::before(trim((string) $name), ' '));
    }

    /** "Handover Project" → "Handover". */
    public static function typeLabel(?string $name): string
    {
        return trim(Str::replaceEnd(' Project', '', (string) $name));
    }

    /**
     * @param  iterable<int, Project>  $projects
     * @return array<int, array<string, mixed>>
     */
    public static function make(iterable $projects): array
    {
        $cards = [];

        foreach ($projects as $project) {
            $type = $project->projectType->getAttribute('name');
            $name = (string) $project->getAttribute('name');

            $cards[] = [
                'id' => $project->id,
                'title' => $name,
                'url' => '/'.$project->getAttribute('slug'),
                'status' => ['value' => self::typeKey($type), 'label' => self::typeLabel($type)],
                'address' => $project->getAttribute('address'),
                'price' => $project->getAttribute('price'),
                'location' => $project->location?->getAttribute('name'),
                'location_id' => $project->getAttribute('location_id'),
                'cover_image' => Media::image($project->image?->getAttribute('path'), $name, $project->id),
            ];
        }

        return $cards;
    }
}
