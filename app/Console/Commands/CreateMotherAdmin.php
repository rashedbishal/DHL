<?php

namespace App\Console\Commands;

use App\Actions\Admin\UpsertMotherAdmin;
use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Database\QueryException;
use Illuminate\Validation\ValidationException;

#[Signature('app:create-mother-admin
    {--name= : Display name of the Mother Admin}
    {--email= : Login email of the Mother Admin}
    {--password-stdin : Read the password from standard input instead of prompting}')]
#[Description('Create the single Mother Admin account, or replace the credentials of the existing one')]
class CreateMotherAdmin extends Command
{
    /**
     * Execute the console command.
     *
     * For unattended use, supply the password via --password-stdin or the
     * MOTHER_ADMIN_PASSWORD environment variable; it is never accepted as an
     * argument so it cannot leak into shell history or the process list.
     */
    public function handle(UpsertMotherAdmin $upsert): int
    {
        $existing = User::query()->motherAdmin()->first();

        if ($existing !== null) {
            $this->components->warn("A Mother Admin already exists ({$existing->email}). Its credentials will be replaced.");
        }

        $name = $this->option('name') ?: ($this->input->isInteractive() ? $this->ask('Name', $existing?->name) : null);
        $email = $this->option('email') ?: ($this->input->isInteractive() ? $this->ask('Email', $existing?->email) : null);
        $password = $this->resolvePassword();

        if (! $name || ! $email || $password === null) {
            $this->components->error('Name, email and password are required. In non-interactive mode pass --name, --email and --password-stdin (or set MOTHER_ADMIN_PASSWORD).');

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
        } catch (QueryException $exception) {
            report($exception);
            $this->components->error('The Mother Admin could not be saved because of a database error. No changes were made.');

            return self::FAILURE;
        }

        $created
            ? $this->components->info("Mother Admin created: {$user->email}")
            : $this->components->info("Mother Admin updated: {$user->email}. Existing sessions were signed out.");

        return self::SUCCESS;
    }

    private function resolvePassword(): ?string
    {
        if ($this->option('password-stdin')) {
            $password = rtrim((string) stream_get_contents(STDIN), "\r\n");

            return $password === '' ? null : $password;
        }

        $fromEnvironment = getenv('MOTHER_ADMIN_PASSWORD');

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
