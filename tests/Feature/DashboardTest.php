<?php

use App\Models\Inquiry;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use App\Models\User;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $response = $this->get(route('dashboard'));
    $response->assertOk();
});

test('the dashboard reports listing, content and enquiry statistics', function () {
    $featured = Property::factory()->featured()->create();
    $rental = Property::factory()->forRent()->create();
    $draft = Property::factory()->draft()->create();
    Project::factory()->count(2)->create();
    Post::factory()->create();

    $recent = Inquiry::factory()->create();
    Inquiry::factory()->create()->forceFill(['read_at' => now()])->save();
    $old = Inquiry::factory()->create();
    $old->forceFill(['created_at' => now()->subDays(45)])->save();

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->component('admin/dashboard')
            ->where('stats', [
                'properties' => 3,
                'published' => 2,
                'featured' => 1,
                'for_sale' => 2,
                'for_rent' => 1,
                'projects' => 2,
                'posts' => 1,
                'unread_inquiries' => 2,
                'inquiries_30_days' => 2,
            ])
            ->has('recentInquiries', 3)
            ->where('recentInquiries.0.id', $old->id)
            ->where('recentInquiries.0.unread', true)
            ->where('recentInquiries.2.id', $recent->id)
            ->has('recentProperties', 3)
            ->where('recentProperties.0.id', $draft->id)
            ->where('recentProperties.0.is_published', false)
            ->where('recentProperties.1.id', $rental->id)
            ->where('recentProperties.2.id', $featured->id));
});

test('the unread enquiry count is shared in the admin area but not on the public site', function () {
    Inquiry::factory()->count(2)->create();
    $user = User::factory()->create();

    $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn ($page) => $page->where('admin.unread_inquiries', 2));
    $this->actingAs($user)->get(route('profile.edit'))->assertInertia(fn ($page) => $page->where('admin.unread_inquiries', 2));
    $this->actingAs($user)->get('/')->assertInertia(fn ($page) => $page->where('admin', null));
});
