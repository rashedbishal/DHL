<?php

namespace Database\Seeders;

/**
 * Sample copy for a fresh install and for `app:refresh-sample-content`. It is
 * invented to preview the design (names, numbers and legal text included) and
 * must be reviewed and replaced from the admin before launch.
 */
class SampleContent
{
    public const MARKER = '[Placeholder]';

    /** @return array<string, string> */
    public static function settings(): array
    {
        return [
            'office_address' => 'House 12, Road 5, Dhanmondi, Dhaka 1205',
            'footer_about' => 'DHL develops considered homes across Bangladesh, from the first sketch to the day we hand over the keys.',
        ];
    }

    public static function careerSubtitle(): string
    {
        return 'Join a team that designs and delivers homes people are proud to live in. We value craft, honesty and people who finish what they start.';
    }

    /** @return list<array{name: string, description: string}> */
    public static function carousel(): array
    {
        return [
            ['name' => 'Homes built to last', 'description' => 'Residences shaped around light, space and the way families really live.'],
            ['name' => 'Light-filled living', 'description' => 'Open plans, tall windows and materials chosen to age well.'],
            ['name' => 'Spaces to unwind', 'description' => 'Quiet courtyards and wellness floors designed into every community.'],
            ['name' => 'Considered interiors', 'description' => 'Warm finishes and careful detail in every room we hand over.'],
            ['name' => 'Neighbourhoods that connect', 'description' => 'Green frontage, shared gardens and streets made for walking.'],
        ];
    }

    /** @return array<string, array<string, mixed>> */
    public static function pageContents(): array
    {
        $about = 'DHL builds residential communities in Dhaka and beyond. We pair careful planning with honest construction, so every home is comfortable on the first day and still well made decades later.';
        $service = fn (string $title, string $description, string $icon = 'building'): array => ['icon' => $icon, 'title' => $title, 'description' => $description];

        return [
            'company_stats' => [
                'stats' => self::stats(),
                'search_stats' => self::stats(),
            ],
            'about_page' => [
                'hero_title' => 'About DHL',
                'hero_subtitle' => $about,
                'story_heading' => 'Our story',
                'story_paragraphs' => [
                    'DHL began with a simple idea: a home should feel considered the moment you walk in. We started with a single apartment building in Dhaka and have grown one careful project at a time.',
                    'Today our teams of architects, engineers and site managers work as one, keeping design, quality and delivery under the same roof so promises made at the start are the ones kept at handover.',
                ],
                'years_value' => '12',
                'years_label' => 'Years of experience',
                'values_heading' => 'What we value',
                'values_intro' => 'Three commitments guide every decision, from the first drawing to the final inspection.',
                'values' => [
                    ['icon' => 'award', 'title' => 'Quality', 'description' => 'Honest materials, careful workmanship and inspections at every stage of the build.'],
                    ['icon' => 'eye', 'title' => 'Transparency', 'description' => 'Clear pricing, clear schedules and regular updates for every buyer.'],
                    ['icon' => 'handshake', 'title' => 'Commitment', 'description' => 'We stay with each project, and each owner, long after handover.'],
                ],
                'md_title' => 'Managing Director',
                'md_name' => 'Farhan Ahmed',
                'hero_image' => 'hero-sample.webp',
                'story_image' => 'story-sample.webp',
                'md_summary' => 'Our Managing Director leads DHL with a focus on thoughtful design and dependable delivery.',
                'cta_heading' => 'Ready to start your journey?',
                'cta_text' => 'Talk to our team about the right home for you.',
            ],
            'home_about' => [
                'heading' => 'About DHL',
                'intro' => $about,
                'services' => [
                    ['title' => 'Residential development', 'description' => 'Apartment communities planned around light, air and everyday ease.'],
                    ['title' => 'Design and planning', 'description' => 'In-house architects shaping layouts that make the most of every plot.'],
                    ['title' => 'Construction management', 'description' => 'Careful site supervision from foundation to finishing.'],
                    ['title' => 'After-sales care', 'description' => 'Dedicated support for handover, documents and maintenance.'],
                ],
                'why_heading' => 'Why work with us',
                'why_text' => 'Every detail is composed to make room for what matters: light, movement, connection and stillness.',
                'features' => [
                    ['stat' => '01', 'title' => 'Thoughtful design', 'description' => 'Homes shaped around real life.'],
                    ['stat' => '02', 'title' => 'Quality materials', 'description' => 'Made to last, and to age beautifully.'],
                    ['stat' => '03', 'title' => 'Connected places', 'description' => 'Neighbourhoods with a strong sense of belonging.'],
                    ['stat' => '04', 'title' => 'Everyday ease', 'description' => 'Luxury measured in how a day feels.'],
                ],
                'cta_heading' => 'Ready to find your next property?',
                'cta_text' => 'Browse our projects or speak with our sales team.',
            ],
            'services_page' => [
                'headline' => 'Our services',
                'intro' => 'From the first site visit to the day you move in, one team looks after every step.',
                'main_services' => [
                    [...$service('Residential development', 'Apartment communities designed, built and delivered end to end.'), 'features' => "Site selection and planning\nArchitecture and interiors\nTransparent payment plans"],
                    [...$service('Design and planning', 'Layouts that respect the plot, the light and the people who will live there.', 'ruler'), 'features' => "Concept and detailed design\nStructural and services engineering\nLandscape planning"],
                    [...$service('Construction management', 'Disciplined site supervision with quality checks at every stage.', 'hammer'), 'features' => "Material testing\nWeekly progress reports\nOn-time handover"],
                ],
                'additional_heading' => 'Additional services',
                'additional_intro' => 'Support that continues after the keys change hands.',
                'additional_services' => [
                    $service('Legal assistance', 'Help with deeds, registration and documentation.', 'landmark'),
                    $service('Home finance guidance', 'Introductions to partner banks and clear repayment planning.', 'calculator'),
                    $service('Interior fit-out', 'Optional finishing packages matched to the building design.', 'sofa'),
                    $service('Property management', 'Maintenance and common-area care for completed communities.', 'key'),
                    $service('Resale support', 'Guidance for owners who are ready to move on.', 'handshake'),
                    $service('Customer care', 'A single point of contact for every question after handover.', 'phone'),
                ],
                'process_heading' => 'How we work',
                'process_intro' => 'A simple, predictable path from first conversation to handover.',
                'process' => [
                    ['title' => 'Discover', 'description' => 'We listen to your needs, budget and timeline.'],
                    ['title' => 'Plan', 'description' => 'We shortlist homes and walk you through plans and pricing.'],
                    ['title' => 'Build', 'description' => 'You follow progress with regular updates from site.'],
                    ['title' => 'Handover', 'description' => 'We inspect together, complete the paperwork and hand over the keys.'],
                ],
                'cta_heading' => 'Ready to get started?',
                'cta_text' => 'Tell us what you are looking for and we will take it from there.',
            ],
            'directors_page' => [
                'headline' => 'Our directors',
                'intro' => 'The people who set the standard for every DHL project.',
            ],
        ];
    }

    /** @return list<array{value: string, label: string}> */
    public static function stats(): array
    {
        return [
            ['value' => '12', 'label' => 'Years of experience'],
            ['value' => '18', 'label' => 'Projects handed over'],
            ['value' => '5', 'label' => 'Ongoing projects'],
            ['value' => '4', 'label' => 'Upcoming projects'],
        ];
    }

    /** @return array<string, string> slug => HTML */
    public static function legalPages(): array
    {
        return [
            'privacy-policy' => '<p>This is a sample policy for design preview and must be reviewed by your legal adviser before launch.</p><p>We collect the details you give us when you make an enquiry, such as your name, phone number and email address, so that we can reply and follow up on your interest in our projects.</p><p>We do not sell your personal information. You may ask us at any time to correct or delete the details we hold about you.</p>',
            'terms-of-service' => '<p>This is a sample document for design preview and must be reviewed by your legal adviser before launch.</p><p>The information on this website is provided in good faith and may change without notice. Project images are illustrative and final specifications are set out in the sale agreement.</p><p>By using this website you agree to use it lawfully and not to copy its content without permission.</p>',
            'refund-policy' => '<p>This is a sample policy for design preview and must be reviewed by your legal adviser before launch.</p><p>Booking amounts and instalments are handled according to the terms of each sale agreement. Any refund request must be made in writing and will be reviewed by our accounts team.</p><p>Please contact our sales office for the terms that apply to your booking.</p>',
        ];
    }

    /** @return list<array{name: string, position: string, bio: string}> */
    public static function directors(): array
    {
        return [
            ['name' => 'Rafiq Hossain', 'position' => 'Chairman', 'bio' => 'Founded DHL with a belief that good homes are built on patience and trust.'],
            ['name' => 'Farhan Ahmed', 'position' => 'Managing Director', 'bio' => 'Leads strategy and delivery across every DHL project.'],
            ['name' => 'Nusrat Karim', 'position' => 'Director, Design', 'bio' => 'Guides the architecture and interiors teams from concept to completion.'],
        ];
    }

    /** @return list<array{name: string, role: string, quote: string}> */
    public static function testimonials(): array
    {
        return [
            ['name' => 'Tanvir Rahman', 'role' => 'Homeowner', 'quote' => 'From the first visit to handover, the team kept every promise. Our apartment feels exactly as it was shown.'],
            ['name' => 'Sadia Islam', 'role' => 'Homeowner', 'quote' => 'The light in our living room is what sold us, and it is even better in person. The finish is excellent.'],
            ['name' => 'Imran Chowdhury', 'role' => 'Investor', 'quote' => 'Clear pricing, regular updates and a project delivered on schedule. I would happily buy from DHL again.'],
        ];
    }

    /** @return list<array{name: string, address: string, description: string}> */
    public static function projects(): array
    {
        return [
            ['name' => 'Meridian Court', 'address' => 'Road 27, Dhanmondi, Dhaka', 'description' => 'A calm courtyard residence of three-bedroom apartments with generous balconies and a rooftop garden.'],
            ['name' => 'Lakeview Terrace', 'address' => 'Gulshan Avenue, Dhaka', 'description' => 'Terraced homes stepping down towards the lake, with open plans and unbroken views.'],
            ['name' => 'Aurora Heights', 'address' => 'Sector 7, Uttara, Dhaka', 'description' => 'A slender tower of light-filled apartments with a residents-only wellness floor.'],
            ['name' => 'Palm Grove Residences', 'address' => 'Bashundhara R/A, Dhaka', 'description' => 'Low-rise apartments set among mature palms, planned for quiet and privacy.'],
            ['name' => 'Cedar & Stone', 'address' => 'Banani, Dhaka', 'description' => 'Warm timber and stone detailing across a boutique collection of family apartments.'],
            ['name' => 'Harbour Point', 'address' => 'Agrabad, Chattogram', 'description' => 'Contemporary residences with a clear view of the port and the hills beyond.'],
        ];
    }
}
