<?php

namespace App\Policies;

use App\Models\User;

/**
 * Administrator account management. Only the Mother Admin manages other
 * administrators, and the Mother Admin account itself can never be edited
 * or deleted through the CMS (only via `php artisan app:create-mother-admin`).
 */
class UserPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->is_mother_admin;
    }

    public function create(User $actor): bool
    {
        return $actor->is_mother_admin;
    }

    public function update(User $actor, User $target): bool
    {
        return $actor->is_mother_admin && ! $target->is_mother_admin;
    }

    public function delete(User $actor, User $target): bool
    {
        return $actor->is_mother_admin && ! $target->is_mother_admin && $actor->isNot($target);
    }
}
