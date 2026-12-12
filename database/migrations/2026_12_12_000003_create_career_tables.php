<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('career_settings', function (Blueprint $table) {
            $table->id();
            $table->string('hero_image')->nullable();
            $table->string('heading')->nullable();
            $table->text('subtitle')->nullable();
            $table->text('no_openings_message')->nullable();
            $table->string('default_email')->nullable();
            $table->timestamps();
        });

        Schema::create('job_posts', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('department')->nullable();
            $table->string('location')->nullable();
            $table->string('job_type')->nullable();
            $table->unsignedInteger('vacancies')->nullable();
            $table->string('experience')->nullable();
            $table->string('salary')->nullable();
            $table->date('deadline')->nullable();
            $table->longText('description');
            $table->string('notification_email')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('job_applications', function (Blueprint $table) {
            $table->id();
            // Applications survive a deleted job post; job_title keeps a snapshot.
            $table->foreignId('job_post_id')->nullable()->constrained('job_posts')->nullOnDelete();
            $table->string('job_title');
            $table->string('name');
            $table->string('phone', 11);
            $table->string('email')->nullable();
            $table->text('message');
            $table->string('cv_path');
            $table->string('cv_original_name');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['job_applications', 'job_posts', 'career_settings'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
