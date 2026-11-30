<?php

use App\Models\User;

test('public registration is not available', function () {
    $this->get('/register')->assertNotFound();
    $response = $this->post('/register', [
        'name' => 'Intruder',
        'email' => 'intruder@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    // No POST route exists: the path only matches the GET-only CMS page route.
    expect($response->status())->toBeIn([404, 405]);

    expect(User::query()->count())->toBe(0);
    $this->assertGuest();
});

test('guests are redirected to login from admin pages', function (string $routeName) {
    $this->get(route($routeName))->assertRedirect(route('login'));
})->with(['dashboard', 'admin.properties.index', 'admin.pages.index', 'admin.media.index', 'admin.inquiries.index', 'admin.settings.edit', 'admin.admins.index']);

test('guests cannot call state-changing admin endpoints', function () {
    $this->post(route('admin.properties.store'), ['title' => 'x'])->assertRedirect(route('login'));
    $this->post(route('admin.media.store'))->assertRedirect(route('login'));
    $this->put(route('admin.settings.update', 'general'), ['site_name' => 'Hacked'])->assertRedirect(route('login'));
});

test('the admin area is noindexed when rendered without SSR', function () {
    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertOk()
        ->assertSee('<meta name="robots" content="noindex,nofollow">', false);
});

test('responses include security headers', function () {
    $this->get('/')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
});
