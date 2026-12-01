<?php

use App\Models\User;

test('the appearance settings page is displayed', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('appearance.edit'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('settings/appearance'));
});

test('guests are redirected from the appearance settings page', function () {
    $this->get(route('appearance.edit'))->assertRedirect(route('login'));
});
