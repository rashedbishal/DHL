<?php

use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    $this->mother = User::factory()->motherAdmin()->create();
    $this->admin = User::factory()->create();
});

test('the policy lets only the mother admin manage other administrators', function () {
    $other = User::factory()->create();

    expect(Gate::forUser($this->mother)->allows('manage-admins'))->toBeTrue()
        ->and(Gate::forUser($this->mother)->allows('viewAny', User::class))->toBeTrue()
        ->and(Gate::forUser($this->mother)->allows('create', User::class))->toBeTrue()
        ->and(Gate::forUser($this->mother)->allows('update', $other))->toBeTrue()
        ->and(Gate::forUser($this->mother)->allows('delete', $other))->toBeTrue()
        // The Mother Admin account itself is never editable or deletable through the CMS.
        ->and(Gate::forUser($this->mother)->allows('update', $this->mother))->toBeFalse()
        ->and(Gate::forUser($this->mother)->allows('delete', $this->mother))->toBeFalse()
        // Regular admins have no administrator-management abilities at all.
        ->and(Gate::forUser($this->admin)->allows('manage-admins'))->toBeFalse()
        ->and(Gate::forUser($this->admin)->allows('viewAny', User::class))->toBeFalse()
        ->and(Gate::forUser($this->admin)->allows('create', User::class))->toBeFalse()
        ->and(Gate::forUser($this->admin)->allows('update', $other))->toBeFalse()
        ->and(Gate::forUser($this->admin)->allows('update', $this->admin))->toBeFalse()
        ->and(Gate::forUser($this->admin)->allows('delete', $other))->toBeFalse()
        ->and(Gate::forUser($this->admin)->allows('update', $this->mother))->toBeFalse();
});

test('regular admins are refused by every administrator management endpoint', function (string $method, string $route, bool $needsId) {
    $target = User::factory()->create();
    $url = route($route, $needsId ? $target->id : []);

    $this->actingAs($this->admin)->{$method}($url, ['name' => 'x', 'email' => 'x@example.com'])->assertForbidden();

    expect($target->fresh())->not->toBeNull();
    expect(User::query()->where('email', 'x@example.com')->exists())->toBeFalse();
})->with([
    'index' => ['get', 'admin.admins.index', false],
    'create' => ['get', 'admin.admins.create', false],
    'store' => ['post', 'admin.admins.store', false],
    'edit' => ['get', 'admin.admins.edit', true],
    'update' => ['put', 'admin.admins.update', true],
    'destroy' => ['delete', 'admin.admins.destroy', true],
]);

test('the mother admin can create an administrator', function () {
    $this->actingAs($this->mother)
        ->post(route('admin.admins.store'), [
            'name' => 'Second Admin',
            'email' => 'Second@Example.com',
            'password' => 'password-123',
            'password_confirmation' => 'password-123',
        ])
        ->assertRedirect();

    $created = User::query()->where('email', 'second@example.com')->sole();

    expect($created->is_mother_admin)->toBeFalse()
        ->and($created->email_verified_at)->not->toBeNull()
        ->and(Hash::check('password-123', $created->password))->toBeTrue();
});

test('creating an administrator requires a confirmed password and a unique email', function () {
    $this->actingAs($this->mother)
        ->post(route('admin.admins.store'), [
            'name' => 'Dup',
            'email' => $this->admin->email,
            'password' => 'password-123',
            'password_confirmation' => 'different-123',
        ])
        ->assertSessionHasErrors([
            'email' => 'The email has already been taken.',
            'password' => 'The password field confirmation does not match.',
        ]);
});

test('the mother admin can update an administrator and keep the password when left blank', function () {
    $originalHash = $this->admin->password;

    $this->actingAs($this->mother)
        ->put(route('admin.admins.update', $this->admin->id), ['name' => 'Renamed', 'email' => $this->admin->email, 'password' => '', 'password_confirmation' => ''])
        ->assertRedirect();

    expect($this->admin->fresh()->name)->toBe('Renamed')
        ->and($this->admin->fresh()->password)->toBe($originalHash);
});

test('submitting is_mother_admin cannot promote an administrator', function () {
    $this->actingAs($this->mother)
        ->put(route('admin.admins.update', $this->admin->id), ['name' => 'Admin', 'email' => $this->admin->email, 'is_mother_admin' => true])
        ->assertRedirect();

    expect($this->admin->fresh()->is_mother_admin)->toBeFalse()
        ->and(User::query()->motherAdmin()->count())->toBe(1);
});

test('the mother admin can delete an administrator but not their own account', function () {
    $this->actingAs($this->mother)->delete(route('admin.admins.destroy', $this->admin->id))->assertRedirect(route('admin.admins.index'));
    expect($this->admin->fresh())->toBeNull();

    $this->actingAs($this->mother)->delete(route('admin.admins.destroy', $this->mother->id))->assertForbidden();
    $this->actingAs($this->mother)->get(route('admin.admins.edit', $this->mother->id))->assertForbidden();
    expect($this->mother->fresh())->not->toBeNull();
});

test('the mother admin cannot delete their own account from profile settings', function () {
    $this->actingAs($this->mother)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertForbidden();

    expect($this->mother->fresh())->not->toBeNull();
});

test('regular admins cannot gain mother admin status through their profile', function () {
    $this->actingAs($this->admin)
        ->patch(route('profile.update'), ['name' => 'Me', 'email' => $this->admin->email, 'is_mother_admin' => true])
        ->assertRedirect();

    expect($this->admin->fresh()->is_mother_admin)->toBeFalse();
});

test('the shared auth payload exposes the mother admin flag but never secrets', function () {
    $this->actingAs($this->mother)
        ->get(route('dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('auth.user.is_mother_admin', true)
            ->missing('auth.user.password')
            ->missing('auth.user.remember_token'));
});

test('the mother admin can open the administrator screens', function () {
    $this->actingAs($this->mother)
        ->get(route('admin.admins.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/resource/index')
            ->has('rows.data', 2)
            ->where('rows.data.0.id', $this->mother->id)
            ->where('rows.data.0.role', 'Mother Admin')
            ->where('rows.data.0.can_edit', false)
            ->where('rows.data.0.can_delete', false)
            ->where('rows.data.1.id', $this->admin->id)
            ->where('rows.data.1.role', 'Admin')
            ->where('rows.data.1.can_edit', true)
            ->where('rows.data.1.can_delete', true));

    $this->actingAs($this->mother)->get(route('admin.admins.create'))->assertOk();

    $this->actingAs($this->mother)
        ->get(route('admin.admins.edit', $this->admin->id))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('values.email', $this->admin->email)
            ->where('values.password', '')
            ->where('values.password_confirmation', ''));
});

test('the mother admin can change an administrator password', function () {
    $originalToken = $this->admin->remember_token;

    $this->actingAs($this->mother)
        ->put(route('admin.admins.update', $this->admin->id), [
            'name' => $this->admin->name,
            'email' => $this->admin->email,
            'password' => 'password-456',
            'password_confirmation' => 'password-456',
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $admin = $this->admin->fresh();

    expect(Hash::check('password-456', $admin->password))->toBeTrue()
        ->and($admin->remember_token)->not->toBe($originalToken);
});
