<?php

use App\Models\Amenity;
use App\Models\Location;
use App\Models\Media;
use App\Models\MediaUsage;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Redirect;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->create();
    $this->type = PropertyType::factory()->create();
    $this->location = Location::factory()->create();
});

function validPropertyPayload(array $overrides = []): array
{
    return [
        'title' => 'Garden Villa',
        'listing_type' => 'sale',
        'status' => 'available',
        'property_type_id' => test()->type->id,
        'location_id' => test()->location->id,
        'price' => 450000,
        'currency' => 'usd',
        'area_unit' => 'sqft',
        'bedrooms' => 4,
        'is_published' => true,
        ...$overrides,
    ];
}

test('an admin can create a property with gallery, amenities, floor plans and specifications', function () {
    [$thumb, $galleryA, $galleryB, $plan] = Media::factory()->count(4)->create();
    $amenities = Amenity::factory()->count(2)->create();

    $this->actingAs($this->admin)
        ->post(route('admin.properties.store'), validPropertyPayload([
            'thumbnail_id' => $thumb->id,
            'images' => [$galleryB->id, $galleryA->id],
            'amenities' => $amenities->pluck('id')->all(),
            'floor_plans' => [['media_id' => $plan->id, 'title' => 'Ground floor', 'area_label' => '1,200 sq ft', 'description' => null]],
            'specifications' => [['label' => 'Facing', 'value' => 'South']],
            'seo' => ['meta_title' => 'Custom SEO title', 'robots_index' => true, 'robots_follow' => true],
        ]))
        ->assertRedirect();

    $property = Property::query()->with(['images', 'amenities', 'floorPlans', 'specifications', 'seo'])->sole();

    expect($property->slug)->toBe('garden-villa')
        ->and($property->currency)->toBe('USD')
        ->and($property->published_at)->not->toBeNull()
        ->and($property->images->pluck('id')->all())->toBe([$galleryB->id, $galleryA->id])
        ->and($property->amenities)->toHaveCount(2)
        ->and($property->floorPlans->sole()->title)->toBe('Ground floor')
        ->and($property->specifications->sole()->value)->toBe('South')
        ->and($property->seo->meta_title)->toBe('Custom SEO title');

    expect(MediaUsage::query()->where('usable_type', 'property')->pluck('media_id')->sort()->values()->all())
        ->toBe(collect([$thumb->id, $galleryA->id, $galleryB->id, $plan->id])->sort()->values()->all());
});

test('creating a property validates required fields and relationships', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.properties.store'), ['title' => '', 'location_id' => 999999, 'listing_type' => 'lease'])
        ->assertSessionHasErrors([
            'title' => 'The title field is required.',
            'status' => 'The status field is required.',
            'location_id' => 'The selected location is invalid.',
            'listing_type' => 'The selected listing type is invalid.',
            'property_type_id',
            'currency',
        ]);

    expect(Property::query()->count())->toBe(0);
});

test('rent periods are only accepted for rentals', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.properties.store'), validPropertyPayload(['listing_type' => 'sale', 'price_period' => 'month']))
        ->assertSessionHasErrors('price_period');
});

test('video urls must be youtube or vimeo links', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.properties.store'), validPropertyPayload(['video_url' => 'https://evil.example.com/video']))
        ->assertSessionHasErrors(['video_url' => 'Enter a valid YouTube or Vimeo video URL.']);
});

test('changing a slug creates a permanent redirect from the old url', function () {
    $property = Property::factory()->create(['slug' => 'old-name', 'property_type_id' => $this->type->id, 'location_id' => $this->location->id]);

    $this->actingAs($this->admin)
        ->put(route('admin.properties.update', $property->id), validPropertyPayload(['title' => $property->title, 'slug' => 'new-name']))
        ->assertRedirect();

    expect(Redirect::query()->where('from_path', '/properties/old-name')->value('to_path'))->toBe('/properties/new-name');

    $this->get('/properties/old-name')->assertRedirect(url('/properties/new-name'))->assertStatus(301);
});

test('slugs must be unique and url safe', function () {
    Property::factory()->create(['slug' => 'taken']);

    $this->actingAs($this->admin)
        ->post(route('admin.properties.store'), validPropertyPayload(['slug' => 'taken']))
        ->assertSessionHasErrors(['slug' => 'The URL slug has already been taken.']);

    $this->actingAs($this->admin)
        ->post(route('admin.properties.store'), validPropertyPayload(['slug' => 'Bad Slug!']))
        ->assertSessionHasErrors('slug');
});

test('updating replaces gallery and floor plans', function () {
    $property = Property::factory()->create();
    $old = Media::factory()->create();
    $new = Media::factory()->create();
    $property->images()->attach($old->id, ['sort_order' => 0]);

    $this->actingAs($this->admin)
        ->put(route('admin.properties.update', $property->id), validPropertyPayload(['images' => [$new->id]]))
        ->assertRedirect();

    expect($property->images()->pluck('media.id')->all())->toBe([$new->id]);
});

test('deleting a property removes its relations and media usage but keeps the media', function () {
    $media = Media::factory()->create();
    $property = Property::factory()->create(['thumbnail_id' => $media->id]);
    $property->images()->attach($media->id, ['sort_order' => 0]);
    $property->syncMediaUsage();

    $this->actingAs($this->admin)->delete(route('admin.properties.destroy', $property->id))->assertRedirect(route('admin.properties.index'));

    expect(Property::query()->count())->toBe(0)
        ->and(MediaUsage::query()->count())->toBe(0)
        ->and($media->fresh())->not->toBeNull();
});

test('the property index can be searched and filtered', function () {
    Property::factory()->create(['title' => 'Sea view loft', 'listing_type' => 'rent', 'price_period' => 'month']);
    Property::factory()->create(['title' => 'Mountain cabin']);

    $this->actingAs($this->admin)
        ->get(route('admin.properties.index', ['search' => 'loft', 'listing_type' => 'rent']))
        ->assertInertia(fn ($page) => $page
            ->component('admin/resource/index')
            ->has('rows.data', 1)
            ->where('rows.data.0.title', 'Sea view loft'));
});

test('a property type in use cannot be deleted', function () {
    Property::factory()->create(['property_type_id' => $this->type->id]);

    $this->actingAs($this->admin)->delete(route('admin.property-types.destroy', $this->type->id))->assertRedirect();

    expect($this->type->fresh())->not->toBeNull();
});

test('an unknown rent period is a validation error, not a server error', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.properties.store'), validPropertyPayload(['listing_type' => 'rent', 'price_period' => 'fortnight']))
        ->assertSessionHasErrors('price_period');

    expect(Property::query()->count())->toBe(0);
});
