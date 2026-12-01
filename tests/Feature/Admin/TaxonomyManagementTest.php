<?php

use App\Models\Amenity;
use App\Models\Location;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->create();
});

test('admins can create, edit, update and delete amenities', function () {
    $this->actingAs($this->admin)->get(route('admin.amenities.index'))->assertOk();
    $this->actingAs($this->admin)->get(route('admin.amenities.create'))->assertOk();

    $this->actingAs($this->admin)
        ->post(route('admin.amenities.store'), ['name' => 'Swimming pool', 'icon' => 'waves', 'sort_order' => 2])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $amenity = Amenity::query()->sole();

    expect($amenity->slug)->toBe('swimming-pool')
        ->and($amenity->icon)->toBe('waves');

    $this->actingAs($this->admin)->get(route('admin.amenities.edit', $amenity->id))->assertOk();

    $this->actingAs($this->admin)
        ->put(route('admin.amenities.update', $amenity->id), ['name' => 'Rooftop pool', 'slug' => 'swimming-pool', 'icon' => 'waves', 'sort_order' => 2])
        ->assertSessionHasNoErrors();

    expect($amenity->fresh()->name)->toBe('Rooftop pool');

    $this->actingAs($this->admin)->delete(route('admin.amenities.destroy', $amenity->id))->assertRedirect(route('admin.amenities.index'));

    expect(Amenity::query()->count())->toBe(0);
});

test('amenities require a name and a known icon', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.amenities.store'), ['name' => '', 'icon' => 'skull'])
        ->assertSessionHasErrors(['name', 'icon']);

    expect(Amenity::query()->count())->toBe(0);
});

test('the amenity index shows how many properties use each amenity', function () {
    $amenity = Amenity::factory()->create(['name' => 'Gym']);
    Property::factory()->count(2)->create()->each(fn (Property $property) => $property->amenities()->attach($amenity->id));

    $this->actingAs($this->admin)
        ->get(route('admin.amenities.index'))
        ->assertInertia(fn ($page) => $page->where('rows.data.0.name', 'Gym')->where('rows.data.0.properties_count', 2));
});

test('admins can create, edit, update and delete an unused property type', function () {
    $this->actingAs($this->admin)->get(route('admin.property-types.index'))->assertOk();
    $this->actingAs($this->admin)->get(route('admin.property-types.create'))->assertOk();

    $this->actingAs($this->admin)
        ->post(route('admin.property-types.store'), ['name' => 'Duplex', 'description' => 'Two-level homes.', 'sort_order' => 0])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $type = PropertyType::query()->sole();

    expect($type->slug)->toBe('duplex');

    $this->actingAs($this->admin)->get(route('admin.property-types.edit', $type->id))->assertOk();

    $this->actingAs($this->admin)
        ->put(route('admin.property-types.update', $type->id), ['name' => 'Duplex homes', 'slug' => 'duplex', 'description' => 'Two-level homes.', 'sort_order' => 0])
        ->assertSessionHasNoErrors();

    expect($type->fresh()->name)->toBe('Duplex homes');

    $this->actingAs($this->admin)->delete(route('admin.property-types.destroy', $type->id))->assertRedirect(route('admin.property-types.index'));

    expect(PropertyType::query()->count())->toBe(0);
});

test('property types in use are flagged as not deletable on the index', function () {
    $used = PropertyType::factory()->create(['name' => 'Apartment 1']);
    $unused = PropertyType::factory()->create(['name' => 'Bungalow 1']);
    Property::factory()->create(['property_type_id' => $used->id]);

    $this->actingAs($this->admin)
        ->get(route('admin.property-types.index'))
        ->assertInertia(fn ($page) => $page
            ->where('rows.data.0.id', $used->id)
            ->where('rows.data.0.can_delete', false)
            ->where('rows.data.0.properties_count', 1)
            ->where('rows.data.1.id', $unused->id)
            ->where('rows.data.1.can_delete', true));
});

test('a location with listings or sub-locations cannot be deleted', function () {
    $city = Location::factory()->create();
    $area = Location::factory()->create(['parent_id' => $city->id, 'type' => 'area']);
    Property::factory()->create(['location_id' => $area->id]);

    $this->actingAs($this->admin)->delete(route('admin.locations.destroy', $city->id))->assertRedirect();
    $this->actingAs($this->admin)->delete(route('admin.locations.destroy', $area->id))->assertRedirect();

    expect($city->fresh())->not->toBeNull()
        ->and($area->fresh())->not->toBeNull();

    $this->actingAs($this->admin)
        ->get(route('admin.locations.edit', $city->id))
        ->assertInertia(fn ($page) => $page->where('item.can_delete', false));
});

test('an empty location can be deleted', function () {
    $location = Location::factory()->create();

    $this->actingAs($this->admin)->delete(route('admin.locations.destroy', $location->id))->assertRedirect(route('admin.locations.index'));

    expect($location->fresh())->toBeNull();
});

test('the location index can be filtered by type', function () {
    $city = Location::factory()->create();
    Location::factory()->create(['type' => 'area', 'parent_id' => $city->id]);

    $this->actingAs($this->admin)
        ->get(route('admin.locations.index', ['type' => 'city']))
        ->assertInertia(fn ($page) => $page->has('rows.data', 1)->where('rows.data.0.id', $city->id));
});

test('a parent location that does not exist is a validation error, not a server error', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.locations.store'), ['name' => 'Gulshan', 'type' => 'area', 'parent_id' => 999999])
        ->assertSessionHasErrors('parent_id');

    expect(Location::query()->count())->toBe(0);
});
