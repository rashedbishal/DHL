<?php

namespace Database\Factories;

use App\Enums\AreaUnit;
use App\Enums\ListingType;
use App\Enums\PropertyStatus;
use App\Models\Location;
use App\Models\Property;
use App\Models\PropertyType;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Property>
 */
class PropertyFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->unique()->sentence(4),
            'short_description' => fake()->sentence(16),
            'description' => fake()->paragraphs(3, true),
            'property_type_id' => PropertyType::factory(),
            'location_id' => Location::factory(),
            'listing_type' => ListingType::Sale,
            'status' => PropertyStatus::Available,
            'price' => fake()->numberBetween(150, 4000) * 1000,
            'currency' => 'USD',
            'bedrooms' => fake()->numberBetween(1, 6),
            'bathrooms' => fake()->numberBetween(1, 5),
            'area' => fake()->numberBetween(600, 6000),
            'area_unit' => AreaUnit::SquareFeet,
            'is_featured' => false,
            'is_published' => true,
        ];
    }

    public function draft(): static
    {
        return $this->state(fn (array $attributes) => ['is_published' => false, 'published_at' => null]);
    }

    public function featured(): static
    {
        return $this->state(fn (array $attributes) => ['is_featured' => true]);
    }

    public function forRent(): static
    {
        return $this->state(fn (array $attributes) => ['listing_type' => ListingType::Rent, 'price_period' => 'month', 'price' => fake()->numberBetween(1, 9) * 1000]);
    }
}
