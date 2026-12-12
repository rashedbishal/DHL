<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('galleries', function (Blueprint $table) {
            $table->id();
            $table->string('type');
            $table->timestamps();
        });

        Schema::create('carousels', function (Blueprint $table) {
            $table->id();
            $table->string('property_name');
            $table->string('description');
            $table->string('image');
            $table->foreignId('project_id')->nullable()->constrained('projects')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('media_coverages', function (Blueprint $table) {
            $table->id();
            $table->string('media_title');
            $table->string('media_type');
            $table->string('news_hyperlink', 1048);
            $table->boolean('isFeatured')->default(false);
            $table->timestamps();
        });

        Schema::create('popups', function (Blueprint $table) {
            $table->id();
            $table->boolean('isEnabled')->default(false);
            $table->string('imagePath')->nullable();
            $table->timestamps();
        });

        Schema::create('testimonials', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('role')->nullable();
            $table->string('company')->nullable();
            $table->unsignedTinyInteger('rating')->default(5);
            $table->text('quote');
            $table->string('property_type')->nullable();
            $table->string('image')->nullable();
            $table->timestamps();
        });

        Schema::create('page_contents', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->json('content');
            $table->timestamps();
        });

        Schema::create('legal_pages', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->longText('content');
            $table->timestamps();
        });

        Schema::create('site_settings', function (Blueprint $table) {
            $table->id();
            $table->string('header_phone')->nullable();
            $table->string('footer_phone')->nullable();
            $table->string('footer_email')->nullable();
            $table->string('whatsapp_number')->nullable();
            $table->string('messenger_link')->nullable();
            $table->string('trade_license_number')->nullable();
            // Branding shown by DHL's header and footer.
            $table->string('logo')->nullable();
            $table->string('logo_inverse')->nullable();
            $table->string('office_address')->nullable();
            $table->string('office_hours')->nullable();
            $table->string('facebook_url')->nullable();
            $table->string('instagram_url')->nullable();
            $table->string('linkedin_url')->nullable();
            $table->string('youtube_url')->nullable();
            $table->string('x_url')->nullable();
            $table->string('footer_about', 500)->nullable();
            $table->string('copyright_text')->nullable();
            $table->timestamps();
        });

        Schema::create('contacts', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email');
            $table->string('phone');
            $table->string('message');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['contacts', 'site_settings', 'legal_pages', 'page_contents', 'testimonials', 'popups', 'media_coverages', 'carousels', 'galleries'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
