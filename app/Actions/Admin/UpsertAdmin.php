<?php

namespace App\Actions\Admin;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Creates the site's single administrator, or replaces the credentials of the
 * existing one.
 */
class UpsertAdmin
{
    /**
     * @return array<int, mixed>
     */
    public static function passwordRules(): array
    {
        $policy = Password::min(12)->letters()->mixedCase()->numbers()->symbols();

        return ['required', 'string', 'max:255', app()->isProduction() ? $policy->uncompromised() : $policy];
    }

    /**
     * @return array{user: User, created: bool}
     *
     * @throws ValidationException
     */
    public function handle(string $name, string $email, string $password): array
    {
        $email = Str::lower(trim($email));

        Validator::make(compact('name', 'email', 'password'), [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => self::passwordRules(),
        ])->validate();

        return DB::transaction(function () use ($name, $email, $password): array {
            $user = User::query()->orderBy('id')->lockForUpdate()->first();
            $created = $user === null;

            $user ??= new User;
            $user->forceFill([
                'name' => trim($name),
                'email' => $email,
                'password' => $password,
                'email_verified_at' => $user->email_verified_at ?? now(),
                'remember_token' => Str::random(60),
            ])->save();

            // Sign the account out everywhere after its credentials change.
            if (! $created && config('session.driver') === 'database') {
                DB::table(config('session.table', 'sessions'))->where('user_id', $user->id)->delete();
            }

            return ['user' => $user, 'created' => $created];
        });
    }
}
