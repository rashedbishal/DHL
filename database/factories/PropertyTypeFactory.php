<?php

namespace Database\Factories;

use App\Models\PropertyType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PropertyType>
 */
class PropertyTypeFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement(['Apartment', 'Villa', 'Penthouse', 'Townhouse', 'Duplex', 'Office', 'Retail', 'Land', 'Studio', 'Bungalow']).' '.fake()->unique()->numberBetween(1, 9999),
            'sort_order' => 0,
        ];
    }
}
