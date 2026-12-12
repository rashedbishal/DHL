<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

function createAdmin(string $email, string $password): int
{
    putenv('ADMIN_PASSWORD='.$password);

    try {
        return test()->artisan('app:create-admin', ['--name' => 'Admin', '--email' => $email, '--no-interaction' => true])->run();
    } finally {
        putenv('ADMIN_PASSWORD');
    }
}

test('it creates a verified administrator', function () {
    expect(createAdmin('Admin@Example.com', 'Str0ng!Password'))->toBe(0);

    $user = User::sole();
    expect($user->email)->toBe('admin@example.com')
        ->and($user->email_verified_at)->not->toBeNull()
        ->and(Hash::check('Str0ng!Password', $user->password))->toBeTrue();
});

test('running it again replaces the credentials instead of adding an account', function () {
    createAdmin('first@example.com', 'Str0ng!Password');
    createAdmin('second@example.com', 'An0ther!Password');

    expect(User::sole()->email)->toBe('second@example.com');
});

test('it rejects a weak password', function () {
    expect(createAdmin('admin@example.com', 'password'))->toBe(1)
        ->and(User::count())->toBe(0);
});

test('there is no public registration', function () {
    $this->get('/register')->assertNotFound();
});
