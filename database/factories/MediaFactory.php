<?php

namespace Database\Factories;

use App\Enums\MediaType;
use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Media>
 */
class MediaFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'disk' => 'public',
            'path' => 'media/test/'.Str::lower(Str::random(12)).'.jpg',
            'original_name' => fake()->word().'.jpg',
            'mime_type' => 'image/jpeg',
            'extension' => 'jpg',
            'type' => MediaType::Image,
            'size' => 102400,
            'width' => 1600,
            'height' => 1067,
            'alt' => fake()->sentence(4),
        ];
    }

    public function document(): static
    {
        return $this->state(fn (array $attributes) => [
            'path' => 'media/test/'.Str::lower(Str::random(12)).'.pdf',
            'mime_type' => 'application/pdf',
            'extension' => 'pdf',
            'type' => MediaType::Document,
            'width' => null,
            'height' => null,
        ]);
    }
}
