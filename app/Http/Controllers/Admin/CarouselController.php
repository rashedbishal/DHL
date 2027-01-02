<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Properties\Project;
use App\Models\Visual\Carousel;
use App\Rules\BuildingPhoto;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** The home banner: five fixed slots that are edited, never added or removed. */
class CarouselController extends Controller
{
    use ListsRecords, SavesContent;

    private const META = [
        'title' => 'Home carousel',
        'singular' => 'Banner',
        'description' => 'The five banners at the top of the home page.',
        'route' => 'admin.carousel',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        $slots = Carousel::query()->with('project:id,name')->orderBy('id')->paginate(self::PER_PAGE);

        return $this->listing($request, $slots, self::META, [
            ['key' => 'image', 'label' => '', 'type' => 'image'],
            ['key' => 'headline', 'label' => 'Headline'],
            ['key' => 'description', 'label' => 'Description', 'type' => 'muted'],
            ['key' => 'project', 'label' => 'Links to', 'type' => 'muted'],
        ], fn (Carousel $slot): array => [
            'image' => ['url' => $slot->getAttribute('image')],
            'headline' => $slot->getAttribute('property_name'),
            'description' => $slot->getAttribute('description'),
            'project' => $slot->project?->getAttribute('name'),
        ], capabilities: ['create' => false, 'delete' => false]);
    }

    public function edit(int $id): Response
    {
        $slot = Carousel::query()->findOrFail($id);

        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Banner', 'index' => route('admin.carousel.index', absolute: false)],
            ['id' => $slot->id, 'title' => "Banner {$slot->id}"],
            [['title' => 'Banner', 'fields' => [
                Field::make('text', 'property_name', 'Headline', 'carousel.property_name', true),
                Field::make('textarea', 'description', 'Description', 'carousel.description', true),
                Field::select('project_id', 'Project it links to', Project::query()->orderBy('name')->pluck('name', 'id')),
                Field::image('image', 'Image (leave empty to keep the current one)', 'carousel', ImageOptimizer::UPLOAD_KB, $slot->getAttribute('image')),
            ]]],
            [
                'property_name' => $slot->getAttribute('property_name'),
                'description' => $slot->getAttribute('description'),
                'project_id' => $slot->getAttribute('project_id'),
                'image' => null,
            ],
        );
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $slot = Carousel::query()->findOrFail($id);

        $validated = $request->validate([
            'property_name' => ['required', 'string', FieldLimits::max('carousel.property_name')],
            'description' => ['required', 'string', FieldLimits::max('carousel.description')],
            'project_id' => ['nullable', 'integer', Rule::exists('projects', 'id')],
            'image' => [...ImageOptimizer::rules(), new BuildingPhoto],
        ]);

        $this->attempt(function () use ($request, $slot, $validated): void {
            $slot->fill([
                'property_name' => $validated['property_name'],
                'description' => $validated['description'],
                'project_id' => $validated['project_id'] ?? null,
            ]);

            $previous = $slot->getRawOriginal('image');

            if ($file = $request->file('image')) {
                $slot->setAttribute('image', $this->storeImage($file, 'home/carousel', "carousel-image-{$slot->id}"));
            }

            $slot->save();

            if ($request->hasFile('image')) {
                $this->deleteFile('home/carousel', $previous);
            }
        }, 'Banner saved.');

        return back();
    }
}
