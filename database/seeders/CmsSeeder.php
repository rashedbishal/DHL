<?php

namespace Database\Seeders;

use App\Cms\SectionRegistry;
use App\Models\Amenity;
use App\Models\Menu;
use App\Models\Page;
use App\Models\PropertyType;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Structural CMS defaults: homepage layout, core pages, navigation, property
 * types and amenities. Safe to run repeatedly; existing records are left alone.
 * Every piece of copy here is placeholder text meant to be edited in the CMS.
 */
class CmsSeeder extends Seeder
{
    public function run(SectionRegistry $registry): void
    {
        DB::transaction(function () use ($registry): void {
            $this->propertyTypes();
            $this->amenities();
            $this->homepage($registry);
            $this->pages($registry);
            $this->menus();
        });
    }

    private function propertyTypes(): void
    {
        foreach (['Apartment', 'Villa', 'Penthouse', 'Townhouse', 'Duplex', 'Commercial', 'Land'] as $index => $name) {
            PropertyType::query()->firstOrCreate(['name' => $name], ['sort_order' => $index]);
        }
    }

    private function amenities(): void
    {
        $amenities = [
            'Swimming pool' => 'waves', 'Gym' => 'dumbbell', 'Parking' => 'car', 'Elevator' => 'elevator',
            'Power backup' => 'zap', '24/7 security' => 'shield', 'CCTV' => 'camera', 'Garden' => 'trees',
            'Air conditioning' => 'snowflake', 'High-speed internet' => 'wifi', 'Furnished' => 'sofa',
            'Kids play area' => 'baby', 'Pet friendly' => 'paw', 'Rooftop terrace' => 'sun',
        ];

        foreach (array_keys($amenities) as $index => $name) {
            Amenity::query()->firstOrCreate(['name' => $name], ['icon' => $amenities[$name], 'sort_order' => $index]);
        }
    }

    private function homepage(SectionRegistry $registry): void
    {
        if (Page::query()->where('is_homepage', true)->exists()) {
            return;
        }

        $page = new Page(['title' => 'Home', 'slug' => 'home', 'is_published' => true]);
        $page->is_homepage = true;
        $page->save();

        $this->sections($page, $registry, [
            ['hero', [
                'eyebrow' => 'Residential · Commercial · Developments',
                'heading' => 'Find a place worth coming home to',
                'subheading' => 'Carefully selected homes, apartments and investment properties, presented with care and represented with integrity.',
                'primary_cta_label' => 'Explore properties',
                'primary_cta_url' => '/properties',
                'secondary_cta_label' => 'Book a viewing',
                'secondary_cta_url' => '/contact',
            ]],
            ['properties', ['eyebrow' => 'Featured', 'heading' => 'Selected residences', 'subheading' => 'A considered selection of homes currently available.', 'source' => 'featured', 'limit' => 6, 'cta_label' => 'View all properties', 'cta_url' => '/properties']],
            ['image_text', [
                'eyebrow' => 'About us',
                'heading' => 'Real estate guided by trust',
                'body' => "Tell your story here. Explain who you are, the neighbourhoods you know best, and how you look after buyers, sellers, tenants and landlords.\n\nEdit this section in **Pages → Home**.",
                'cta_label' => 'More about us',
                'cta_url' => '/about',
            ]],
            ['stats', ['eyebrow' => 'In numbers', 'heading' => 'A track record you can verify', 'items' => []], false],
            ['locations', ['eyebrow' => 'Neighbourhoods', 'heading' => 'Explore by location', 'limit' => 6]],
            ['services', ['eyebrow' => 'What we do', 'heading' => 'Services for every stage', 'limit' => 4, 'cta_label' => 'All services', 'cta_url' => '/services']],
            ['projects', ['eyebrow' => 'Developments', 'heading' => 'Projects', 'limit' => 3, 'featured_only' => false, 'cta_label' => 'View projects', 'cta_url' => '/projects']],
            ['features', [
                'eyebrow' => 'Why work with us',
                'heading' => 'Our approach',
                'items' => [
                    ['title' => 'Honest advice', 'description' => 'Clear, realistic guidance on price, timing and next steps.'],
                    ['title' => 'Local knowledge', 'description' => 'Deep familiarity with the neighbourhoods we represent.'],
                    ['title' => 'Discretion', 'description' => 'Private viewings and confidential handling of every enquiry.'],
                    ['title' => 'End-to-end support', 'description' => 'From the first viewing to handover, one team looks after you.'],
                ],
            ]],
            ['testimonials', ['eyebrow' => 'Client stories', 'heading' => 'In their words', 'limit' => 6]],
            ['blog', ['eyebrow' => 'Insights', 'heading' => 'From the journal', 'limit' => 3, 'cta_label' => 'Read the blog', 'cta_url' => '/blog']],
            ['cta', [
                'heading' => 'Ready to find your next property?',
                'body' => 'Tell us what you are looking for and we will arrange a private viewing.',
                'primary_cta_label' => 'Contact us',
                'primary_cta_url' => '/contact',
                'secondary_cta_label' => 'Browse listings',
                'secondary_cta_url' => '/properties',
            ]],
        ]);
    }

    private function pages(SectionRegistry $registry): void
    {
        $pages = [
            'about' => ['About us', true, [
                ['image_text', ['eyebrow' => 'Our story', 'heading' => 'About us', 'body' => 'Introduce your agency here: your history, values and the people behind it.']],
                ['features', ['eyebrow' => 'What we value', 'heading' => 'Our principles', 'items' => []], false],
                ['team', ['eyebrow' => 'The team', 'heading' => 'Meet the people behind the work']],
                ['cta', ['heading' => 'Let’s talk about your plans', 'primary_cta_label' => 'Get in touch', 'primary_cta_url' => '/contact']],
            ]],
            'contact' => ['Contact us', true, [
                ['contact', ['eyebrow' => 'Contact', 'heading' => 'Get in touch', 'body' => 'Send us a message or call us. We usually reply within one business day.', 'show_form' => true, 'show_details' => true, 'show_map' => true]],
                ['faq', ['eyebrow' => 'FAQ', 'heading' => 'Frequently asked questions', 'limit' => 8]],
            ]],
            'privacy-policy' => ['Privacy policy', false, [
                ['rich_text', ['heading' => 'Privacy policy', 'body' => 'Replace this placeholder with your privacy policy before publishing this page.']],
            ]],
            'terms-and-conditions' => ['Terms & conditions', false, [
                ['rich_text', ['heading' => 'Terms & conditions', 'body' => 'Replace this placeholder with your terms and conditions before publishing this page.']],
            ]],
        ];

        foreach ($pages as $slug => [$title, $published, $sections]) {
            if (Page::query()->where('slug', $slug)->exists()) {
                continue;
            }

            $page = Page::query()->create(['title' => $title, 'slug' => $slug, 'is_published' => $published]);
            $this->sections($page, $registry, $sections);
        }
    }

    /**
     * @param  list<array{0: string, 1: array<string, mixed>, 2?: bool}>  $sections
     */
    private function sections(Page $page, SectionRegistry $registry, array $sections): void
    {
        foreach ($sections as $index => $definition) {
            [$type, $data] = $definition;

            $page->sections()->create([
                'type' => $type,
                'data' => $registry->sanitize($type, [...$registry->defaults($type), ...$data]),
                'is_enabled' => $definition[2] ?? true,
                'sort_order' => $index,
            ]);
        }
    }

    private function menus(): void
    {
        $menus = [
            'header' => [
                ['Buy', '/buy'], ['Rent', '/rent'], ['Projects', '/projects'], ['Locations', '/locations'],
                ['Services', '/services'], ['About', '/about'], ['Contact', '/contact'],
            ],
            'footer_primary' => [['For sale', '/buy'], ['For rent', '/rent'], ['Projects', '/projects'], ['Locations', '/locations']],
            'footer_secondary' => [['About us', '/about'], ['Services', '/services'], ['Blog', '/blog'], ['Contact', '/contact']],
            'footer_legal' => [],
        ];

        foreach ($menus as $location => $items) {
            $menu = Menu::query()->firstOrCreate(['location' => $location], ['name' => Menu::LOCATIONS[$location]]);

            if ($menu->items()->exists()) {
                continue;
            }

            foreach ($items as $index => [$label, $url]) {
                $menu->items()->create(['label' => $label, 'url' => $url, 'sort_order' => $index]);
            }
        }
    }
}
