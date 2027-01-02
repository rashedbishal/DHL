<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('floor_plans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('title', 80);
            $table->string('unit_type', 40)->nullable();
            $table->string('floor_range', 60)->nullable();
            $table->string('size', 60)->nullable();
            $table->string('bedroom', 40)->nullable();
            $table->string('bathroom', 40)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->string('image');
            $table->unsignedSmallInteger('width');
            $table->unsignedSmallInteger('height');
            $table->string('pdf')->nullable();
            // Clickable areas; corner points are fractions (0 to 1) of the image, so they fit any size.
            $table->json('areas')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('floor_plans');
    }
};
