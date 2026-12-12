<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('project_types', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('locations', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('address')->nullable();
            $table->string('google_map_url', 1080)->nullable();
            $table->string('floors')->nullable();
            $table->string('size')->nullable();
            $table->text('description')->nullable();
            $table->text('surroundings')->nullable();
            $table->integer('price')->nullable();
            // Free text ("2027", "Mar 2027"), shown as typed.
            $table->string('construction_start_date', 100)->nullable();
            $table->string('handover_date', 100)->nullable();
            $table->boolean('isFeatured')->nullable();
            // Business "Project ID"; every attachment is keyed on it, not on `id`.
            $table->string('project_id')->unique();
            $table->foreignId('project_type_id')->constrained()->cascadeOnDelete();
            $table->foreignId('location_id')->constrained()->cascadeOnDelete();
            $table->string('slug')->unique();
            $table->timestamps();
        });

        Schema::create('details', function (Blueprint $table) {
            $table->id();
            $table->string('apartment_size', 300)->nullable();
            $table->string('bedroom')->nullable();
            $table->string('bathroom')->nullable();
            $table->string('balcony')->nullable();
            $table->string('kitchen')->nullable();
            $table->string('living_dining')->nullable();
            $table->string('parking')->nullable();
            $table->string('garage_no')->nullable();
            $table->string('garage_size')->nullable();
            $table->string('apartment_direction')->nullable();
            $table->string('youtube_video_id')->nullable();
            $table->string('detailable_id');
            $table->string('detailable_type');
            $table->timestamps();
        });

        Schema::create('facilities', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('facilitable', function (Blueprint $table) {
            $table->id();
            $table->foreignId('facility_id')->constrained('facilities')->cascadeOnDelete();
            $table->string('facilitable_id');
            $table->string('facilitable_type');
            $table->unique(['facility_id', 'facilitable_id']);
        });

        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->string('description', 1048)->nullable();
            $table->timestamps();
        });

        Schema::create('taggable', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->string('taggable_id');
            $table->string('taggable_type');
            $table->unique(['tag_id', 'taggable_id']);
        });

        Schema::create('project_images', function (Blueprint $table) {
            $table->id();
            $table->string('image');
            $table->string('project_id');
            $table->foreign('project_id')->references('project_id')->on('projects')
                ->cascadeOnUpdate()->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('images', function (Blueprint $table) {
            $table->id();
            $table->string('path');
            $table->string('title')->nullable();
            $table->string('description', 512)->nullable();
            $table->string('imageable_id');
            $table->string('imageable_type');
            $table->timestamps();
        });

        Schema::create('videos', function (Blueprint $table) {
            $table->id();
            $table->string('path');
            $table->string('title')->nullable();
            $table->string('description', 512)->nullable();
            $table->string('videoable_id');
            $table->string('videoable_type');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['videos', 'images', 'project_images', 'taggable', 'tags', 'facilitable', 'facilities', 'details', 'projects', 'locations', 'project_types'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
