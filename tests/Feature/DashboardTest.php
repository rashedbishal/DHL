<?php

use App\Models\Inquiry\Contact;
use App\Models\User;

test('guests are redirected to the login page', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

test('the dashboard reports project, enquiry and application counts', function () {
    $contact = ['name' => 'Test', 'email' => 'test@example.com', 'phone' => '01700000000', 'message' => 'Hello'];
    Contact::create($contact);
    Contact::create($contact)->forceFill(['created_at' => now()->subDays(45)])->save();

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/dashboard')
            ->where('stats', [
                'projects' => 0,
                'featured' => 0,
                'to_confirm' => 0,
                'enquiries' => 2,
                'enquiries_30_days' => 1,
                'applications' => 0,
                'applications_30_days' => 0,
            ]));
});
