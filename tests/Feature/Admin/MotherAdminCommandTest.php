<?php

use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Hash;
use Illuminate\Testing\PendingCommand;

const STRONG_PASSWORD = 'Str0ng!Mother-Pass';

afterEach(function () {
    putenv('MOTHER_ADMIN_PASSWORD');
});

function runCreateMotherAdmin(array $options, string $password = STRONG_PASSWORD): PendingCommand
{
    putenv('MOTHER_ADMIN_PASSWORD='.$password);

    return test()->artisan('app:create-mother-admin', [...$options, '--no-interaction' => true]);
}

test('it creates the mother admin with a hashed password', function () {
    runCreateMotherAdmin(['--name' => 'Owner', '--email' => 'Owner@Example.com'])
        ->expectsOutputToContain('Mother Admin created: owner@example.com')
        ->assertSuccessful();

    $user = User::query()->sole();

    expect($user->is_mother_admin)->toBeTrue()
        ->and($user->email)->toBe('owner@example.com')
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->password)->not->toBe(STRONG_PASSWORD)
        ->and(Hash::check(STRONG_PASSWORD, $user->password))->toBeTrue();
});

test('running it again replaces the existing mother admin instead of adding another', function () {
    $existing = User::factory()->motherAdmin()->create(['email' => 'old@example.com']);

    runCreateMotherAdmin(['--name' => 'New Owner', '--email' => 'new@example.com'], 'An0ther!Strong-Pass')
        ->expectsOutputToContain('Mother Admin updated: new@example.com')
        ->assertSuccessful();

    expect(User::query()->motherAdmin()->count())->toBe(1)
        ->and(User::query()->count())->toBe(1);

    $existing->refresh();
    expect($existing->email)->toBe('new@example.com')
        ->and($existing->name)->toBe('New Owner')
        ->and(Hash::check('An0ther!Strong-Pass', $existing->password))->toBeTrue();
});

test('it does not promote a regular admin when the email is already taken', function () {
    User::factory()->create(['email' => 'admin@example.com']);

    runCreateMotherAdmin(['--name' => 'Owner', '--email' => 'admin@example.com'])
        ->expectsOutputToContain('This email already belongs to another administrator account.')
        ->assertFailed();

    expect(User::query()->motherAdmin()->count())->toBe(0);
});

test('it rejects weak passwords and invalid emails without saving anything', function () {
    runCreateMotherAdmin(['--name' => 'Owner', '--email' => 'not-an-email'], 'short')
        ->expectsOutputToContain('The email field must be a valid email address.')
        ->expectsOutputToContain('The password field must be at least 12 characters.')
        ->assertFailed();

    expect(User::query()->count())->toBe(0);
});

test('non-interactive mode requires a password from stdin or the environment', function () {
    $this->artisan('app:create-mother-admin', ['--name' => 'Owner', '--email' => 'owner@example.com', '--no-interaction' => true])
        ->expectsOutputToContain('Name, email and password are required.')
        ->assertFailed();

    expect(User::query()->count())->toBe(0);
});

test('interactive mode collects the password through hidden prompts', function () {
    $this->artisan('app:create-mother-admin')
        ->expectsQuestion('Name', 'Owner')
        ->expectsQuestion('Email', 'owner@example.com')
        ->expectsQuestion('Password (min. 12 characters, mixed case, numbers and symbols)', STRONG_PASSWORD)
        ->expectsQuestion('Confirm password', STRONG_PASSWORD)
        ->assertSuccessful();

    expect(User::query()->motherAdmin()->sole()->email)->toBe('owner@example.com');
});

test('interactive mode fails when the password confirmation does not match', function () {
    $this->artisan('app:create-mother-admin')
        ->expectsQuestion('Name', 'Owner')
        ->expectsQuestion('Email', 'owner@example.com')
        ->expectsQuestion('Password (min. 12 characters, mixed case, numbers and symbols)', STRONG_PASSWORD)
        ->expectsQuestion('Confirm password', 'Different!Pass123')
        ->expectsOutputToContain('The passwords do not match.')
        ->assertFailed();

    expect(User::query()->count())->toBe(0);
});

test('the database itself refuses a second mother admin', function () {
    User::factory()->motherAdmin()->create();

    expect(fn () => User::factory()->motherAdmin()->create())->toThrow(QueryException::class);
});

test('the mother admin flag cannot be mass assigned', function () {
    $user = User::factory()->create();

    $user->fill(['is_mother_admin' => true])->save();

    expect($user->fresh()->is_mother_admin)->toBeFalse();
});
