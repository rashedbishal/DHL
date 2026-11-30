<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Administrator accounts are never seeded. Create the Mother Admin with
     * `php artisan app:create-mother-admin`.
     */
    public function run(): void
    {
        $this->call(CmsSeeder::class);
    }
}
