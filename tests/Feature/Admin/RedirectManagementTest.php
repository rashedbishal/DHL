<?php

use App\Models\Redirect;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->create();
});

test('admins can create, edit, update and delete redirects', function () {
    $this->actingAs($this->admin)->get(route('admin.redirects.index'))->assertOk();
    $this->actingAs($this->admin)->get(route('admin.redirects.create'))->assertOk();

    $this->actingAs($this->admin)
        ->post(route('admin.redirects.store'), ['from_path' => '/old-offers', 'to_path' => '/properties', 'status_code' => '302'])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $redirect = Redirect::query()->sole();

    expect($redirect->from_path)->toBe('/old-offers')
        ->and($redirect->to_path)->toBe('/properties')
        ->and((int) $redirect->status_code)->toBe(302);

    $this->actingAs($this->admin)
        ->get(route('admin.redirects.edit', $redirect->id))
        ->assertInertia(fn ($page) => $page->where('values.from_path', '/old-offers')->where('values.status_code', '302'));

    $this->actingAs($this->admin)
        ->put(route('admin.redirects.update', $redirect->id), ['from_path' => '/old-offers', 'to_path' => 'https://example.com/offers', 'status_code' => '301'])
        ->assertSessionHasNoErrors();

    expect($redirect->fresh()->to_path)->toBe('https://example.com/offers')
        ->and((int) $redirect->fresh()->status_code)->toBe(301);

    $this->get('/old-offers')->assertStatus(301)->assertRedirect('https://example.com/offers');

    $this->actingAs($this->admin)->delete(route('admin.redirects.destroy', $redirect->id))->assertRedirect(route('admin.redirects.index'));

    expect(Redirect::query()->count())->toBe(0);
});

test('redirect source paths must be unique site paths', function (string $fromPath) {
    Redirect::factory()->create(['from_path' => '/taken']);

    $this->actingAs($this->admin)
        ->post(route('admin.redirects.store'), ['from_path' => $fromPath, 'to_path' => '/properties', 'status_code' => '301'])
        ->assertSessionHasErrors('from_path');

    expect(Redirect::query()->count())->toBe(1);
})->with([
    'missing leading slash' => 'old-page',
    'the homepage' => '/',
    'contains a space' => '/old page',
    'contains a query string' => '/old?page=1',
    'contains a fragment' => '/old#top',
    'already redirected' => '/taken',
]);

test('redirect targets must be safe urls and the type must be 301 or 302', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.redirects.store'), ['from_path' => '/a', 'to_path' => 'javascript:alert(1)', 'status_code' => '301'])
        ->assertSessionHasErrors('to_path');

    $this->actingAs($this->admin)
        ->post(route('admin.redirects.store'), ['from_path' => '/a', 'to_path' => '//evil.example.com', 'status_code' => '301'])
        ->assertSessionHasErrors('to_path');

    $this->actingAs($this->admin)
        ->post(route('admin.redirects.store'), ['from_path' => '/a', 'to_path' => '/properties', 'status_code' => '307'])
        ->assertSessionHasErrors('status_code');

    expect(Redirect::query()->count())->toBe(0);
});

test('a redirect can keep its own source path when updated', function () {
    $redirect = Redirect::factory()->create(['from_path' => '/keep-me']);

    $this->actingAs($this->admin)
        ->put(route('admin.redirects.update', $redirect->id), ['from_path' => '/keep-me', 'to_path' => '/rent', 'status_code' => '301'])
        ->assertSessionHasNoErrors();

    expect($redirect->fresh()->to_path)->toBe('/rent');
});

test('the redirect index can be searched and shows hit counts', function () {
    Redirect::factory()->create(['from_path' => '/old-villas', 'to_path' => '/properties']);
    $redirect = Redirect::factory()->create(['from_path' => '/old-blog', 'to_path' => '/blog']);
    $redirect->forceFill(['hits' => 7])->save();

    $this->actingAs($this->admin)
        ->get(route('admin.redirects.index', ['search' => 'blog']))
        ->assertInertia(fn ($page) => $page
            ->has('rows.data', 1)
            ->where('rows.data.0.from_path', '/old-blog')
            ->where('rows.data.0.hits', 7)
            ->where('rows.data.0.view_url', null));
});
