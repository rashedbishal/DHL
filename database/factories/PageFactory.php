<?php

namespace Database\Factories;

use App\Models\Page;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Page>
 */
class PageFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->unique()->words(2, true),
            'is_published' => true,
            'sort_order' => 0,
        ];
    }

    public function homepage(): static
    {
        return $this->state(fn (array $attributes) => ['title' => 'Home', 'slug' => 'home'])
            ->afterMaking(fn (Page $page) => $page->is_homepage = true);
    }
}
