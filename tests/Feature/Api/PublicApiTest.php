<?php

use App\Models\Inquiry;
use App\Models\Location;
use App\Models\Property;
use App\Models\User;

test('the property endpoint returns published listings with pagination metadata', function () {
    $published = Property::factory()->create(['title' => 'Canal House']);
    Property::factory()->draft()->create();

    $this->getJson(route('api.v1.properties.index'))
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $published->id)
        ->assertJsonPath('data.0.url', $published->publicPath())
        ->assertJsonPath('meta.total', 1)
        ->assertJsonStructure(['data' => [['id', 'title', 'price', 'listing_type' => ['value', 'label'], 'location']], 'links', 'meta']);
});

test('the property endpoint filters listings', function () {
    $location = Location::factory()->create(['slug' => 'harbour']);
    $match = Property::factory()->forRent()->create(['location_id' => $location->id]);
    Property::factory()->create(['location_id' => $location->id]);

    $this->getJson(route('api.v1.properties.index', ['listing' => 'rent', 'location' => 'harbour']))
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $match->id);
});

test('invalid api filters return validation errors', function () {
    $this->getJson(route('api.v1.properties.index', ['listing' => 'steal', 'per_page' => 500]))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['listing', 'per_page']);
});

test('property detail hides drafts', function () {
    $published = Property::factory()->create();
    $draft = Property::factory()->draft()->create();

    $this->getJson(route('api.v1.properties.show', $published->slug))->assertOk()->assertJsonPath('data.title', $published->title);
    $this->getJson(route('api.v1.properties.show', $draft->slug))->assertNotFound();
});

test('locations and property types are listed with published counts', function () {
    $property = Property::factory()->create();

    $this->getJson(route('api.v1.locations.index'))->assertOk()->assertJsonPath('data.0.properties_count', 1);
    $this->getJson(route('api.v1.property-types.index'))->assertOk()->assertJsonPath('data.0.slug', $property->propertyType->slug);
});

test('the public api never exposes private data', function () {
    Inquiry::factory()->create(['email' => 'lead@example.com']);
    User::factory()->create(['email' => 'admin@example.com']);
    Property::factory()->create();

    $body = $this->getJson(route('api.v1.properties.index'))->getContent()
        .$this->getJson(route('api.v1.locations.index'))->getContent();

    expect($body)->not->toContain('lead@example.com')->not->toContain('admin@example.com');
    $this->getJson('/api/v1/inquiries')->assertNotFound();
    $this->getJson('/api/v1/users')->assertNotFound();
});

test('private admin json endpoints require authentication', function () {
    $this->getJson(route('admin.media.browse'))->assertUnauthorized();
    $this->postJson(route('admin.media.store'))->assertUnauthorized();
});

test('the public api is rate limited', function () {
    foreach (range(1, 60) as $attempt) {
        $this->getJson(route('api.v1.property-types.index'))->assertOk();
    }

    $this->getJson(route('api.v1.property-types.index'))->assertTooManyRequests();
});

test('missing api resources return json 404s', function () {
    $this->getJson('/api/v1/properties/does-not-exist')->assertNotFound()->assertJsonStructure(['message']);
    $this->getJson('/api/v1/nothing-here')->assertNotFound()->assertHeader('Content-Type', 'application/json');

    // Clients that do not send an Accept header (e.g. curl) must also get JSON, never the HTML error page.
    $this->get('/api/v1/properties/does-not-exist')->assertNotFound()->assertHeader('Content-Type', 'application/json');
    $this->get('/api/v1/nothing-here')->assertNotFound()->assertHeader('Content-Type', 'application/json');
});
