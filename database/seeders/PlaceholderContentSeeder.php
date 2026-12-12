<?php

namespace Database\Seeders;

use App\Models\Career\CareerSetting;
use App\Models\Config\Director;
use App\Models\Config\LegalPage;
use App\Models\Config\PageContent;
use App\Models\Config\SiteSetting;
use App\Models\Releases\Popup;
use App\Models\Visual\Carousel;
use App\Models\Visual\Testimonial;
use Illuminate\Database\Seeder;

/**
 * Starting content for every CMS screen. All of it is placeholder text to be
 * replaced from the CMS. Existing records are left alone.
 */
class PlaceholderContentSeeder extends Seeder
{
    public function run(): void
    {
        $this->settings();
        $this->carousel();
        $this->pageContents();
        $this->legalPages();
        $this->testimonials();
        $this->servicesAndDirectors();

        if (! Popup::query()->exists()) {
            Popup::forceCreate(['id' => 1, 'isEnabled' => false]);
        }

        if (! CareerSetting::query()->exists()) {
            CareerSetting::forceCreate([
                'id' => 1,
                'heading' => 'Build your career with DHL',
                'subtitle' => '[Placeholder] Tell candidates why they should join your team.',
                'no_openings_message' => 'There are currently no open positions. You can still send us your application below.',
            ]);
        }
    }

    private function settings(): void
    {
        if (SiteSetting::query()->exists()) {
            return;
        }

        SiteSetting::forceCreate([
            'id' => 1,
            'header_phone' => '+8801000000000',
            'footer_phone' => '+8801000000000',
            'footer_email' => 'info@example.com',
            'office_address' => '[Placeholder] Office address, Dhaka',
            'office_hours' => 'Saturday to Thursday, 10am to 6pm',
            'footer_about' => '[Placeholder] A short description of DHL for the footer.',
            'copyright_text' => '© {year} DHL. All rights reserved.',
        ]);
    }

    /** The home carousel has exactly five slots, ids 1-5. */
    private function carousel(): void
    {
        foreach (range(1, 5) as $slot) {
            if (Carousel::query()->whereKey($slot)->exists()) {
                continue;
            }

            $file = "carousel-placeholder-{$slot}.webp";
            PlaceholderImage::store("home/carousel/{$file}", 1920, 1080, $slot * 6);

            Carousel::forceCreate([
                'id' => $slot,
                'property_name' => "Placeholder headline {$slot}",
                'description' => 'Placeholder description for this banner.',
                'image' => $file,
            ]);
        }
    }

    private function pageContents(): void
    {
        $stats = [
            ['value' => '0', 'label' => 'Years of experience'],
            ['value' => '0', 'label' => 'Projects handed over'],
            ['value' => '0', 'label' => 'Ongoing projects'],
            ['value' => '0', 'label' => 'Upcoming projects'],
        ];
        $text = '[Placeholder] Replace this text from the CMS.';

        $sections = [
            'company_stats' => ['stats' => $stats, 'search_stats' => $stats],
            'about_page' => [
                'hero_title' => 'About DHL',
                'hero_subtitle' => $text,
                'hero_credentials' => '',
                'hero_image' => null,
                'story_heading' => 'Our story',
                'story_paragraphs' => [$text, $text],
                'story_image' => null,
                'years_value' => '0',
                'years_label' => 'Years of experience',
                'values_heading' => 'What we value',
                'values_intro' => $text,
                'values' => [
                    ['title' => 'Quality', 'description' => $text],
                    ['title' => 'Transparency', 'description' => $text],
                    ['title' => 'Commitment', 'description' => $text],
                ],
                'md_title' => 'Managing Director',
                'md_name' => '',
                'md_summary' => $text,
                'md_image' => null,
                'cta_heading' => 'Ready to start your journey?',
                'cta_text' => $text,
                'md_message_heading' => '',
                'md_message_greeting' => '',
                'md_message_body' => '',
                'md_message_signoff' => '',
            ],
            'home_about' => [
                'hero_headline' => '',
                'heading' => 'About DHL',
                'intro' => $text,
                'services' => array_map(fn (int $number): array => ['title' => "Service {$number}", 'description' => $text], range(1, 4)),
                'why_heading' => 'Why work with us',
                'why_text' => $text,
                'features' => array_map(fn (int $number): array => ['stat' => '0'.$number, 'title' => "Reason {$number}", 'description' => $text], range(1, 4)),
                'cta_heading' => 'Ready to find your next property?',
                'cta_text' => $text,
            ],
            'seo' => [],
        ];

        foreach ($sections as $key => $content) {
            PageContent::firstOrCreate(['key' => $key], ['content' => $content]);
        }
    }

    private function legalPages(): void
    {
        $titles = [
            'privacy-policy' => 'Privacy Policy',
            'terms-of-service' => 'Terms of Service',
            'refund-policy' => 'Refund Policy',
        ];

        foreach ($titles as $slug => $title) {
            LegalPage::firstOrCreate(['slug' => $slug], [
                'title' => $title,
                'content' => "<p>[Placeholder] Write your {$title} here from the CMS before launch.</p>",
            ]);
        }
    }

    private function servicesAndDirectors(): void
    {
        $text = '[Placeholder] Replace this text from the CMS.';
        $service = fn (string $title, string $icon): array => ['icon' => $icon, 'title' => $title, 'description' => $text];

        PageContent::firstOrCreate(['key' => 'services_page'], ['content' => [
            'headline' => 'Our services',
            'intro' => $text,
            'main_services' => array_map(fn (int $number): array => [
                ...$service("Main service {$number}", 'building'),
                'features' => "First feature\nSecond feature",
            ], range(1, 3)),
            'additional_heading' => 'Additional services',
            'additional_intro' => $text,
            'additional_services' => array_map(fn (int $number): array => $service("Service {$number}", 'sparkles'), range(1, 6)),
            'process_heading' => 'How we work',
            'process_intro' => $text,
            'process' => array_map(fn (int $number): array => ['title' => "Step {$number}", 'description' => $text], range(1, 4)),
            'cta_heading' => 'Ready to get started?',
            'cta_text' => $text,
        ]]);

        PageContent::firstOrCreate(['key' => 'directors_page'], ['content' => ['headline' => 'Our directors', 'intro' => $text]]);

        if (Director::query()->exists()) {
            return;
        }

        foreach (range(1, 3) as $number) {
            Director::create([
                'name' => "Placeholder director {$number}",
                'position' => 'Director',
                'bio' => '[Placeholder] One line about this director.',
                'sort_order' => $number,
            ]);
        }
    }

    private function testimonials(): void
    {
        if (Testimonial::query()->exists()) {
            return;
        }

        foreach (range(1, 3) as $number) {
            Testimonial::create([
                'name' => "Placeholder client {$number}",
                'role' => 'Homeowner',
                'rating' => 5,
                'quote' => '[Placeholder] Replace with a real client quote before launch.',
            ]);
        }
    }
}
