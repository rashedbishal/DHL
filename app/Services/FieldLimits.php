<?php

namespace App\Services;

use App\Support\Seo;

/**
 * Maximum lengths (in characters) of every free-text form field, CMS and public.
 *
 * Single source of truth: controllers validate with {@see self::max()}, and the
 * whole list is shared to the front end as the `fieldLimits` Inertia prop, where
 * inputs use it for `maxLength` and the "(x/y)" counters. Limits are sized to what
 * the public pages display well, never above the database column.
 */
class FieldLimits
{
    public const LIMITS = [
        // Properties (Add / Update)
        'property.name' => 80,
        'property.project_id' => 30,
        'property.address' => 150,
        'property.google_map_url' => 1080, // projects.google_map_url is varchar(1080)
        'property.description' => 500,
        'property.surroundings' => 500,
        'property.apartment_size' => 300, // details.apartment_size is varchar(300)
        'property.detail' => 100, // project size, bedroom, bathroom, balcony, kitchen, living/dining, parking, garage no./size
        'property.date' => 50, // construction start / handover date, free text ("2027", "Mar 2027", "Late 2027"); varchar(100)

        // Floor plans
        'plan.title' => 80,
        'plan.unit_type' => 40,
        'plan.floor_range' => 60,
        'plan.size' => 60,
        'plan.rooms' => 40,
        'plan.area_label' => 60,

        // "To confirm" list
        'gap.topic' => 150,
        'gap.text' => 500,

        // Media coverage
        'media.title' => 150,
        'media.type' => 30,
        'media.link' => 1048, // media_coverages.news_hyperlink is varchar(1048)

        // Project configuration
        'facility.name' => 40,
        'tag.name' => 40,
        'tag.description' => 300,

        // Gallery
        'gallery.title' => 64,
        'gallery.description' => 512,

        // Carousel banners
        'carousel.property_name' => 100,
        'carousel.description' => 150,

        // Testimonials
        'testimonial.name' => 60,
        'testimonial.role' => 60,
        'testimonial.company' => 80,
        'testimonial.property_type' => 60,
        'testimonial.quote' => 300,

        // Legal pages
        'legal.title' => 100,

        // Site settings + admin login
        'settings.phone' => 20, // header phone, footer phone, WhatsApp number
        'settings.email' => 255,
        'settings.messenger_link' => 255,
        'settings.trade_license' => 50,
        'settings.office' => 255, // office address, opening hours, copyright line
        'settings.footer_about' => 500, // site_settings.footer_about is varchar(500)
        'settings.social_link' => 255,

        // Career: job posts and page settings
        'career.job_text' => 100, // title, department, location, experience, salary
        'career.email' => 255,
        'career.heading' => 120,
        'career.subtitle' => 400,
        'career.no_openings' => 600,

        // Page content (About / Home / MD message)
        'page.text' => 255,
        'page.long' => 2000,
        'page.hero_headline' => 120,
        'page.stat_value' => 20,
        'page.stat_label' => 60,
        'page.feature_stat' => 30,
        'page.md_message_heading' => 120,
        'page.md_message_body' => 6000,
        'page.md_message_signoff' => 60,
        'page.seo_title' => Seo::TITLE_MAX,
        'page.seo_description' => Seo::DESCRIPTION_MAX,

        'popup.link' => 255,

        // Services and Directors pages
        'services.heading' => 120,
        'services.text' => 500,
        'services.title' => 80,
        'services.list' => 1000, // feature bullets, one per line
        'director.name' => 80,
        'director.position' => 80,
        'director.bio' => 160,
        'director.full_bio' => 3000,
        'director.list' => 2000, // education, experience and achievements, one per line
        'director.phone' => 30,
        'director.link' => 255,

        // Public: contact form (contacts.message is varchar(255))
        'contact.name' => 100,
        'contact.email' => 254,
        'contact.phone' => 20,
        'contact.message' => 255,

        // Public: career application
        'apply.name' => 100,
        'apply.email' => 254,
        'apply.position' => 100,
        'apply.message' => 5000,

        // Public: chat widget
        'chat.message' => 1000,
    ];

    /** The limit for a field key, e.g. FieldLimits::get('property.name') === 80. */
    public static function get(string $key): int
    {
        return self::LIMITS[$key];
    }

    /** A Laravel `max:` rule for a field key, e.g. 'max:80'. */
    public static function max(string $key): string
    {
        return 'max:'.self::get($key);
    }
}
