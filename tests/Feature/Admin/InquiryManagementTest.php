<?php

use App\Models\Inquiry;
use App\Models\Property;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->create();
});

test('admins can list, search and filter enquiries', function () {
    Inquiry::factory()->create(['name' => 'Alice Buyer', 'type' => 'viewing']);
    Inquiry::factory()->create(['name' => 'Bob Seller', 'type' => 'general']);

    $this->actingAs($this->admin)
        ->get(route('admin.inquiries.index', ['search' => 'alice', 'type' => 'viewing']))
        ->assertInertia(fn ($page) => $page->has('rows.data', 1)->where('rows.data.0.name', 'Alice Buyer'));
});

test('opening an enquiry marks it as read and shows the related property', function () {
    $property = Property::factory()->create(['title' => 'Harbour Loft']);
    $inquiry = Inquiry::factory()->create(['type' => 'property', 'property_id' => $property->id]);

    $this->actingAs($this->admin)
        ->get(route('admin.inquiries.show', $inquiry))
        ->assertInertia(fn ($page) => $page->component('admin/inquiries/show')->where('inquiry.property.title', 'Harbour Loft'));

    expect($inquiry->fresh()->read_at)->not->toBeNull();
});

test('admins can delete an enquiry', function () {
    $inquiry = Inquiry::factory()->create();

    $this->actingAs($this->admin)->delete(route('admin.inquiries.destroy', $inquiry))->assertRedirect(route('admin.inquiries.index'));

    expect($inquiry->fresh())->toBeNull();
});

test('guests cannot read enquiries', function () {
    $inquiry = Inquiry::factory()->create();

    $this->get(route('admin.inquiries.show', $inquiry))->assertRedirect(route('login'));
    $this->getJson(route('admin.inquiries.show', $inquiry))->assertUnauthorized();
});
