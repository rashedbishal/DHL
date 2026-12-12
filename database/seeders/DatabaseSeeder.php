<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Administrator accounts are never seeded. Create the admin with
     * `php artisan app:create-admin`.
     */
    public function run(): void
    {
        $this->call([ReferenceSeeder::class, PlaceholderContentSeeder::class]);

        if (! app()->isProduction()) {
            $this->call(DemoProjectSeeder::class);
        }
    }
}
