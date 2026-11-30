<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('properties', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('reference_code', 40)->nullable()->unique();
            $table->string('short_description', 500)->nullable();
            $table->longText('description')->nullable();
            $table->foreignId('property_type_id')->constrained()->restrictOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('location_id')->constrained()->restrictOnDelete();
            $table->string('listing_type', 10);
            $table->string('status', 20)->index();
            $table->decimal('price', 15, 2)->nullable();
            $table->char('currency', 3);
            $table->string('price_period', 20)->nullable();
            $table->string('address')->nullable();
            $table->unsignedTinyInteger('bedrooms')->nullable()->index();
            $table->unsignedTinyInteger('bathrooms')->nullable();
            $table->decimal('area', 12, 2)->nullable();
            $table->string('area_unit', 10);
            $table->decimal('land_area', 12, 2)->nullable();
            $table->string('land_area_unit', 10)->nullable();
            $table->unsignedSmallInteger('year_built')->nullable();
            $table->foreignId('thumbnail_id')->nullable()->constrained('media')->restrictOnDelete();
            $table->foreignId('video_id')->nullable()->constrained('media')->restrictOnDelete();
            $table->string('video_url', 2048)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->boolean('is_featured')->default(false);
            $table->boolean('is_published')->default(false);
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->index(['is_published', 'listing_type', 'price']);
            $table->index(['is_published', 'published_at']);
            $table->index(['is_published', 'is_featured']);
        });

        Schema::create('property_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->foreignId('media_id')->constrained('media')->restrictOnDelete();
            $table->string('caption')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
        });

        Schema::create('property_floor_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->foreignId('media_id')->constrained('media')->restrictOnDelete();
            $table->string('title');
            $table->string('area_label')->nullable();
            $table->text('description')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
        });

        Schema::create('property_specifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->string('label');
            $table->string('value');
            $table->unsignedInteger('sort_order')->default(0);
        });

        Schema::create('amenity_property', function (Blueprint $table) {
            $table->foreignId('amenity_id')->constrained()->cascadeOnDelete();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->primary(['amenity_id', 'property_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('amenity_property');
        Schema::dropIfExists('property_specifications');
        Schema::dropIfExists('property_floor_plans');
        Schema::dropIfExists('property_images');
        Schema::dropIfExists('properties');
    }
};
