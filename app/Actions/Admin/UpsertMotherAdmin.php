<?php

namespace App\Actions\Admin;

use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Creates the single Mother Admin, or replaces the credentials of the existing one.
 *
 * Exactly one Mother Admin can exist: the row is locked while it is updated and the
 * `users.is_mother_admin` unique index rejects any concurrent second insert.
 */
class UpsertMotherAdmin
{
    /**
     * Password policy for the highest-privilege account.
     *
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
     * @throws QueryException when the database rejects the write (e.g. a concurrent second Mother Admin)
     */
    public function handle(string $name, string $email, string $password): array
    {
        $email = Str::lower(trim($email));
        $existingMotherId = User::query()->motherAdmin()->value('id');

        Validator::make(compact('name', 'email', 'password'), [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'string', 'email', 'max:255',
                Rule::unique(User::class, 'email')->ignore($existingMotherId),
            ],
            'password' => self::passwordRules(),
        ], [
            'email.unique' => 'This email already belongs to another administrator account.',
        ])->validate();

        return DB::transaction(function () use ($name, $email, $password): array {
            $user = User::query()->motherAdmin()->lockForUpdate()->first();
            $created = $user === null;

            $user ??= new User;
            $user->forceFill([
                'name' => trim($name),
                'email' => $email,
                'password' => $password,
                'is_mother_admin' => true,
                'email_verified_at' => $user->email_verified_at ?? now(),
                'remember_token' => Str::random(60),
            ])->save();

            if (! $created) {
                $this->invalidateSessions($user);
            }

            return ['user' => $user, 'created' => $created];
        });
    }

    /**
     * Sign the account out everywhere after its credentials change.
     */
    private function invalidateSessions(User $user): void
    {
        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))->where('user_id', $user->id)->delete();
        }
    }
}
