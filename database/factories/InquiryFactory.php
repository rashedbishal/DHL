<?php

namespace Database\Factories;

use App\Enums\InquiryType;
use App\Models\Inquiry;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Inquiry>
 */
class InquiryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'type' => InquiryType::General,
            'name' => fake()->name(),
            'email' => fake()->safeEmail(),
            'phone' => '+1 555 0100',
            'message' => fake()->paragraph(),
        ];
    }
}
