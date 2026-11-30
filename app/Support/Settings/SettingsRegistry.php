<?php

namespace App\Support\Settings;

use App\Cms\Field;
use App\Enums\AreaUnit;

/**
 * Declares every site-wide setting, grouped into the tabs of the admin settings screen.
 */
class SettingsRegistry
{
    /**
     * @return array<string, array{label: string, description: string, fields: array<int, Field>}>
     */
    public static function groups(): array
    {
        return [
            'general' => [
                'label' => 'General',
                'description' => 'Brand identity shown across the website.',
                'fields' => [
                    Field::text('site_name', 'Website name')->required()->max(80)->default('Your Agency'),
                    Field::text('tagline', 'Tagline')->max(120),
                    Field::textarea('site_description', 'Website description')->max(300)->help('Used as the default meta description and in structured data.'),
                    Field::image('logo', 'Logo')->help('Shown on light backgrounds. PNG or WebP with transparency recommended.'),
                    Field::image('logo_inverse', 'Logo for dark backgrounds')->help('Used over hero images and in the footer.'),
                    Field::image('favicon', 'Favicon')->help('Square PNG, at least 192×192px.'),
                    Field::text('copyright_text', 'Copyright text')->max(200)->default('© {year} Your Agency. All rights reserved.')->help('{year} is replaced with the current year.'),
                ],
            ],
            'contact' => [
                'label' => 'Contact',
                'description' => 'Contact information used in the header, footer, contact page and structured data.',
                'fields' => [
                    Field::email('contact_email', 'Contact email'),
                    Field::text('contact_phone', 'Primary phone')->max(40),
                    Field::text('contact_phone_secondary', 'Secondary phone')->max(40),
                    Field::textarea('office_address', 'Office address')->max(400),
                    Field::text('office_city', 'City')->max(100),
                    Field::text('office_country', 'Country')->max(100),
                    Field::text('office_hours', 'Office hours')->max(160),
                    Field::url('map_embed_url', 'Google Maps embed URL')->help('Google Maps → Share → Embed a map → copy the src URL (starts with https://www.google.com/maps/embed).'),
                    Field::email('inquiry_notification_email', 'Send new enquiries to')->help('Leave empty to only store enquiries in the dashboard.'),
                ],
            ],
            'header' => [
                'label' => 'Header',
                'description' => 'Top navigation bar. Menu links are managed under Navigation.',
                'fields' => [
                    Field::text('header_cta_label', 'Button label')->max(40)->default('Book a viewing'),
                    Field::url('header_cta_url', 'Button link')->default('/contact'),
                    Field::boolean('header_show_phone', 'Show phone number')->default(true),
                ],
            ],
            'footer' => [
                'label' => 'Footer',
                'description' => 'Footer content. Footer link columns are managed under Navigation.',
                'fields' => [
                    Field::textarea('footer_about', 'About text')->max(500),
                    Field::text('footer_primary_heading', 'Column 1 heading')->max(60)->default('Explore'),
                    Field::text('footer_secondary_heading', 'Column 2 heading')->max(60)->default('Company'),
                    Field::boolean('footer_show_social', 'Show social links')->default(true),
                ],
            ],
            'theme' => [
                'label' => 'Theme',
                'description' => 'Brand colours applied across the public website.',
                'fields' => [
                    Field::color('color_primary', 'Primary (ink)')->default('#1d2a26'),
                    Field::color('color_accent', 'Accent')->default('#a67c45'),
                    Field::color('color_surface', 'Background')->default('#f6f2ec'),
                ],
            ],
            'listings' => [
                'label' => 'Listings',
                'description' => 'Defaults for property listings.',
                'fields' => [
                    Field::text('default_currency', 'Default currency (ISO code)')->max(3)->default('USD'),
                    Field::select('default_area_unit', 'Default area unit', AreaUnit::labels())->default('sqft'),
                    Field::number('listings_per_page', 'Properties per page')->between(6, 48)->default(12),
                ],
            ],
            'seo' => [
                'label' => 'SEO',
                'description' => 'Search engine defaults. Individual pages can override these.',
                'fields' => [
                    Field::text('seo_title_suffix', 'Title suffix')->max(80)->help('Appended to page titles, e.g. "| Your Agency". Leave empty to use the website name.'),
                    Field::textarea('seo_default_description', 'Default meta description')->max(300),
                    Field::image('seo_default_image', 'Default social sharing image')->help('1200×630px recommended.'),
                    Field::select('seo_organization_type', 'Business type for structured data', ['RealEstateAgent' => 'Real estate agent', 'Organization' => 'Organization (developer / company)'])->default('RealEstateAgent'),
                    Field::boolean('seo_allow_indexing', 'Allow search engines to index the website')->default(true)->help('Turn off on staging sites. Adds noindex everywhere and blocks crawling in robots.txt.'),
                    Field::textarea('robots_txt_extra', 'Additional robots.txt rules')->max(2000),
                    Field::text('google_site_verification', 'Google Search Console verification code')->max(120),
                    Field::text('bing_site_verification', 'Bing Webmaster verification code')->max(120),
                ],
            ],
            'widgets' => [
                'label' => 'Chat widgets',
                'description' => 'Floating Messenger and WhatsApp buttons. No third-party scripts are loaded.',
                'fields' => [
                    Field::boolean('whatsapp_enabled', 'Enable WhatsApp'),
                    Field::text('whatsapp_number', 'WhatsApp number')->max(20)->help('International format without "+" or spaces, e.g. 8801700000000.'),
                    Field::textarea('whatsapp_message', 'Default WhatsApp message')->max(300),
                    Field::text('whatsapp_tooltip', 'WhatsApp tooltip')->max(60)->default('Chat on WhatsApp'),
                    Field::boolean('messenger_enabled', 'Enable Messenger'),
                    Field::url('messenger_url', 'Messenger link')->help('Your m.me link, e.g. https://m.me/yourpage'),
                    Field::text('messenger_tooltip', 'Messenger tooltip')->max(60)->default('Message us'),
                    Field::select('widget_position', 'Position', ['right' => 'Bottom right', 'left' => 'Bottom left'])->default('right'),
                    Field::boolean('widget_animate', 'Subtle attention animation')->default(true),
                    Field::boolean('widget_show_mobile', 'Show on mobile')->default(true),
                    Field::boolean('widget_show_desktop', 'Show on desktop')->default(true),
                ],
            ],
        ];
    }

    /**
     * @return array<string, Field>
     */
    public static function fields(): array
    {
        static $fields = null;

        return $fields ??= collect(self::groups())
            ->flatMap(fn (array $group): array => $group['fields'])
            ->keyBy(fn (Field $field): string => $field->name)
            ->all();
    }

    public static function isMediaField(string $key): bool
    {
        return (self::fields()[$key] ?? null)?->isMedia() ?? false;
    }
}
