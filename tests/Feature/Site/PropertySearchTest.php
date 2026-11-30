<?php

use App\Models\Location;
use App\Models\Property;
use App\Models\PropertyType;

test('buy and rent pages only show the matching listing type', function () {
    $sale = Property::factory()->create();
    $rent = Property::factory()->forRent()->create();

    $this->get('/buy')->assertInertia(fn ($page) => $page->has('properties.data', 1)->where('properties.data.0.id', $sale->id));
    $this->get('/rent')->assertInertia(fn ($page) => $page->has('properties.data', 1)->where('properties.data.0.id', $rent->id));
});

test('listings can be filtered by type, location, price, bedrooms and keyword', function () {
    $villa = PropertyType::factory()->create(['slug' => 'villa']);
    $city = Location::factory()->create(['slug' => 'dhaka']);
    $area = Location::factory()->create(['slug' => 'gulshan', 'parent_id' => $city->id]);

    $match = Property::factory()->create(['title' => 'Lakeside villa', 'property_type_id' => $villa->id, 'location_id' => $area->id, 'price' => 500000, 'bedrooms' => 4]);
    Property::factory()->create(['property_type_id' => $villa->id, 'location_id' => $area->id, 'price' => 900000, 'bedrooms' => 4]);
    Property::factory()->create(['property_type_id' => $villa->id, 'location_id' => $area->id, 'price' => 500000, 'bedrooms' => 2]);
    Property::factory()->create(['location_id' => $area->id, 'price' => 500000, 'bedrooms' => 4]);

    $this->get('/properties?'.http_build_query(['type' => 'villa', 'location' => 'dhaka', 'min_price' => 100000, 'max_price' => 600000, 'beds' => 3, 'q' => 'lakeside']))
        ->assertInertia(fn ($page) => $page->has('properties.data', 1)->where('properties.data.0.id', $match->id));
});

test('keyword search treats sql wildcards literally', function () {
    Property::factory()->create(['title' => 'Plain apartment']);

    $this->get('/properties?q=%25')->assertInertia(fn ($page) => $page->has('properties.data', 0));
});

test('invalid filter values are ignored instead of erroring', function () {
    Property::factory()->count(2)->create();

    $this->get('/properties?'.http_build_query(['beds' => 'lots', 'sort' => 'DROP TABLE', 'listing' => 'steal', 'min_price' => '-5']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->has('properties.data', 2)->where('filters', []));
});

test('listings can be sorted by price', function () {
    $cheap = Property::factory()->create(['price' => 100000]);
    $expensive = Property::factory()->create(['price' => 900000]);

    $this->get('/properties?sort=price_desc')->assertInertia(fn ($page) => $page->where('properties.data.0.id', $expensive->id));
    $this->get('/properties?sort=price_asc')->assertInertia(fn ($page) => $page->where('properties.data.0.id', $cheap->id));
});

test('listings are paginated', function () {
    Property::factory()->count(14)->create();

    $this->get('/properties')->assertInertia(fn ($page) => $page->has('properties.data', 12)->where('properties.meta.last_page', 2));
    $this->get('/properties?page=2')->assertInertia(fn ($page) => $page->has('properties.data', 2));
    $this->get('/properties?page=3')->assertNotFound();
});
