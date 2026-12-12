<?php

namespace App\Console\Commands;

use App\Actions\Admin\UpsertAdmin;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Validation\ValidationException;

#[Signature('app:create-admin
    {--name= : Display name of the administrator}
    {--email= : Login email of the administrator}
    {--password-stdin : Read the password from standard input instead of prompting}')]
#[Description('Create the single administrator account, or replace its credentials')]
class CreateAdmin extends Command
{
    /**
     * For unattended use, supply the password via --password-stdin or the
     * ADMIN_PASSWORD environment variable; it is never accepted as an argument
     * so it cannot leak into shell history or the process list.
     */
    public function handle(UpsertAdmin $upsert): int
    {
        $existing = User::query()->orderBy('id')->first();

        if ($existing !== null) {
            $this->components->warn("An administrator already exists ({$existing->email}). Its credentials will be replaced.");
        }

        $name = $this->option('name') ?: ($this->input->isInteractive() ? $this->ask('Name', $existing?->name) : null);
        $email = $this->option('email') ?: ($this->input->isInteractive() ? $this->ask('Email', $existing?->email) : null);
        $password = $this->resolvePassword();

        if (! $name || ! $email || $password === null) {
            $this->components->error('Name, email and password are required. In non-interactive mode pass --name, --email and --password-stdin (or set ADMIN_PASSWORD).');

            return self::FAILURE;
        }

        try {
            ['user' => $user, 'created' => $created] = $upsert->handle($name, $email, $password);
        } catch (ValidationException $exception) {
            foreach ($exception->errors() as $messages) {
                foreach ($messages as $message) {
                    $this->components->error($message);
                }
            }

            return self::FAILURE;
        }

        $created
            ? $this->components->info("Administrator created: {$user->email}")
            : $this->components->info("Administrator updated: {$user->email}. Existing sessions were signed out.");

        return self::SUCCESS;
    }

    private function resolvePassword(): ?string
    {
        if ($this->option('password-stdin')) {
            $password = rtrim((string) stream_get_contents(STDIN), "\r\n");

            return $password === '' ? null : $password;
        }

        $fromEnvironment = getenv('ADMIN_PASSWORD');

        if (is_string($fromEnvironment) && $fromEnvironment !== '') {
            return $fromEnvironment;
        }

        if (! $this->input->isInteractive()) {
            return null;
        }

        $password = (string) $this->secret('Password (min. 12 characters, mixed case, numbers and symbols)');
        $confirmation = (string) $this->secret('Confirm password');

        if ($password !== $confirmation) {
            $this->components->error('The passwords do not match.');

            return null;
        }

        return $password === '' ? null : $password;
    }
}
