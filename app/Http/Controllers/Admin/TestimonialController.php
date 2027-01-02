<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\ListsRecords;
use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Visual\Testimonial;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class TestimonialController extends Controller
{
    use ListsRecords, SavesContent;

    private const META = [
        'title' => 'Testimonials',
        'singular' => 'Testimonial',
        'description' => 'Client quotes shown on the home page.',
        'route' => 'admin.testimonials',
    ];

    private const TEXT = ['name', 'role', 'company', 'property_type', 'quote'];

    public function index(Request $request): Response|RedirectResponse
    {
        $search = $this->search($request);

        $items = Testimonial::query()
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderBy('id')
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return $this->listing($request, $items, self::META, [
            ['key' => 'image', 'label' => '', 'type' => 'image'],
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'quote', 'label' => 'Quote', 'type' => 'muted'],
            ['key' => 'rating', 'label' => 'Rating', 'type' => 'number'],
        ], fn (Testimonial $item): array => [
            'image' => $item->getAttribute('image') ? ['url' => $item->getAttribute('image')] : null,
            'name' => $item->getAttribute('name'),
            'quote' => $item->getAttribute('quote'),
            'rating' => $item->getAttribute('rating'),
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $id): Response
    {
        return $this->form(Testimonial::query()->findOrFail($id));
    }

    public function store(Request $request): RedirectResponse
    {
        $this->validateItem($request);
        $item = new Testimonial;

        return $this->attempt(fn () => $this->persist($request, $item), 'Testimonial added.')
            ? to_route('admin.testimonials.edit', $item->id)
            : back();
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $item = Testimonial::query()->findOrFail($id);
        $this->validateItem($request);
        $this->attempt(fn () => $this->persist($request, $item), 'Testimonial saved.');

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        $item = Testimonial::query()->findOrFail($id);
        $this->deleteFile('testimonials', $item->getRawOriginal('image'));
        $item->delete();
        $this->toast('Testimonial deleted.');

        return $this->afterDelete('admin.testimonials');
    }

    private function validateItem(Request $request): void
    {
        $request->validate([
            'name' => ['required', 'string', FieldLimits::max('testimonial.name')],
            'role' => ['nullable', 'string', FieldLimits::max('testimonial.role')],
            'company' => ['nullable', 'string', FieldLimits::max('testimonial.company')],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'quote' => ['required', 'string', FieldLimits::max('testimonial.quote')],
            'property_type' => ['nullable', 'string', FieldLimits::max('testimonial.property_type')],
            'image' => ImageOptimizer::rules(),
        ]);
    }

    private function persist(Request $request, Testimonial $item): void
    {
        $item->fill($request->only([...self::TEXT, 'rating']));
        $previous = $item->getRawOriginal('image');

        if ($file = $request->file('image')) {
            $item->setAttribute('image', $this->storeImage($file, 'testimonials', 'testimonial', 600));
        }

        $item->save();

        if ($request->hasFile('image')) {
            $this->deleteFile('testimonials', $previous);
        }
    }

    private function form(?Testimonial $item): Response
    {
        $values = ['rating' => $item?->getAttribute('rating') ?? 5, 'image' => null];

        foreach (self::TEXT as $key) {
            $values[$key] = (string) $item?->getAttribute($key);
        }

        return $this->editor(
            ['title' => self::META['title'], 'singular' => 'Testimonial', 'description' => self::META['description'], 'index' => route('admin.testimonials.index', absolute: false)],
            $item ? ['id' => $item->id, 'title' => $item->getAttribute('name'), 'can_delete' => true] : null,
            [['title' => 'Testimonial', 'fields' => [
                Field::make('text', 'name', 'Name', 'testimonial.name', true),
                Field::make('text', 'role', 'Role', 'testimonial.role'),
                Field::make('text', 'company', 'Company', 'testimonial.company'),
                Field::make('text', 'property_type', 'Property type', 'testimonial.property_type'),
                Field::make('number', 'rating', 'Rating (1 to 5)', required: true, min_value: 1, max_value: 5),
                Field::make('textarea', 'quote', 'Quote', 'testimonial.quote', true),
                Field::image('image', 'Photo', 'testimonial', ImageOptimizer::UPLOAD_KB, $item?->getAttribute('image')),
            ]]],
            $values,
            $item ? null : route('admin.testimonials.store', absolute: false),
        );
    }
}
