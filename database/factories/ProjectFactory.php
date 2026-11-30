<?php

namespace Database\Factories;

use App\Enums\ProjectStatus;
use App\Models\Project;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Project>
 */
class ProjectFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->unique()->words(3, true),
            'tagline' => fake()->sentence(6),
            'short_description' => fake()->sentence(14),
            'description' => fake()->paragraphs(2, true),
            'status' => ProjectStatus::UnderConstruction,
            'currency' => 'USD',
            'is_featured' => false,
            'is_published' => true,
            'sort_order' => 0,
        ];
    }
}
