<?php

use App\Models\Inquiry;
use App\Models\Project;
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

test('enquiries can be filtered by read status', function () {
    $unread = Inquiry::factory()->create();
    $read = Inquiry::factory()->create();
    $read->forceFill(['read_at' => now()])->save();

    $this->actingAs($this->admin)
        ->get(route('admin.inquiries.index', ['status' => 'unread']))
        ->assertInertia(fn ($page) => $page->has('rows.data', 1)->where('rows.data.0.id', $unread->id)->where('rows.data.0.unread', true));

    $this->actingAs($this->admin)
        ->get(route('admin.inquiries.index', ['status' => 'read']))
        ->assertInertia(fn ($page) => $page->has('rows.data', 1)->where('rows.data.0.id', $read->id)->where('rows.data.0.unread', false));
});

test('invalid enquiry filters are rejected', function () {
    $this->actingAs($this->admin)
        ->from(route('admin.inquiries.index'))
        ->get(route('admin.inquiries.index', ['type' => 'spam', 'status' => 'archived']))
        ->assertRedirect(route('admin.inquiries.index'))
        ->assertSessionHasErrors(['type', 'status']);
});

test('an enquiry about a project shows the project', function () {
    $project = Project::factory()->create(['title' => 'River Park']);
    $inquiry = Inquiry::factory()->create(['project_id' => $project->id]);

    $this->actingAs($this->admin)
        ->get(route('admin.inquiries.show', $inquiry))
        ->assertInertia(fn ($page) => $page
            ->where('inquiry.project.title', 'River Park')
            ->where('inquiry.project.url', $project->publicPath())
            ->where('inquiry.property', null));
});
