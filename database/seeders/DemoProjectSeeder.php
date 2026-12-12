<?php

namespace Database\Seeders;

use App\Models\Config\Details;
use App\Models\Config\Facility;
use App\Models\Config\Location;
use App\Models\Config\ProjectType;
use App\Models\Config\Tag;
use App\Models\Properties\Project;
use App\Models\Visual\Image;
use App\Models\Visual\ProjectImage;
use Illuminate\Database\Seeder;

/**
 * Demo projects for local development and design review. Every Project ID
 * starts with "DEMO-" so they are easy to delete before launch.
 */
class DemoProjectSeeder extends Seeder
{
    public function run(): void
    {
        $types = ProjectType::query()->orderBy('id')->get();
        $location = Location::query()->where('name', 'Dhaka')->firstOrFail();

        foreach (range(1, 6) as $number) {
            $code = 'DEMO-'.$number;

            if (Project::query()->where('project_id', $code)->exists()) {
                continue;
            }

            $type = $types[($number - 1) % $types->count()];

            $project = new Project;
            $project->forceFill([
                'name' => SampleContent::projects()[$number - 1]['name'],
                'address' => SampleContent::projects()[$number - 1]['address'],
                'floors' => 'G+9',
                'size' => '5 Katha',
                'description' => SampleContent::projects()[$number - 1]['description'],
                'handover_date' => '2028',
                'isFeatured' => $number <= 4,
                'project_id' => $code,
                'project_type_id' => $type->id,
                'location_id' => $location->id,
            ])->save();

            $details = new Details;
            $details->forceFill(['apartment_size' => '1,200-1,500 sq ft', 'bedroom' => '3', 'bathroom' => '3']);
            $project->details()->save($details);

            $project->facilities()->sync(Facility::query()->limit(5)->pluck('id'));
            $project->tags()->sync(Tag::query()->limit(2)->pluck('id'));

            $thumbnail = strtolower($code).'-thumbnail.webp';
            PlaceholderImage::store("properties/propertyThumbs/{$thumbnail}", 1000, 700, $number * 5);
            $image = new Image;
            $image->path = $thumbnail;
            $image->project()->associate($project);
            $image->save();

            $gallery = strtolower($code).'-gallery.webp';
            PlaceholderImage::store($type->storageFolder()."/{$gallery}", 1600, 1000, $number * 8);
            $projectImage = new ProjectImage;
            $projectImage->image = $gallery;
            $projectImage->project()->associate($project);
            $projectImage->save();
        }
    }
}
