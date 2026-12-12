<?php

namespace App\Support;

/**
 * The `seo` prop read by the public pages.
 */
class Seo
{
    /** Title/description limits (roughly what Google shows). */
    public const TITLE_MAX = 60;

    public const DESCRIPTION_MAX = 160;

    /**
     * Public pages with their built-in titles and descriptions, keyed as stored in
     * the `seo` page content, which can override both.
     */
    public const PAGES = [
        'home' => ['label' => 'Home', 'title' => 'Real estate developer', 'description' => 'Homes and commercial projects by DHL.'],
        'about' => ['label' => 'About', 'title' => 'About us', 'description' => 'Who DHL is and how we work.'],
        'services' => ['label' => 'Services', 'title' => 'Our services', 'description' => 'The real estate services DHL offers.'],
        'properties' => ['label' => 'Properties (all)', 'title' => 'Properties', 'description' => 'Upcoming, ongoing and handed-over projects by DHL.'],
        'upcoming' => ['label' => 'Upcoming Projects', 'title' => 'Upcoming projects', 'description' => 'Upcoming projects by DHL.'],
        'ongoing' => ['label' => 'Ongoing Projects', 'title' => 'Ongoing projects', 'description' => 'Projects by DHL currently under construction.'],
        'handover' => ['label' => 'Handover Projects', 'title' => 'Handed-over projects', 'description' => 'Completed and handed-over projects by DHL.'],
        'managing_director' => ['label' => 'MD\'s Message', 'title' => 'Message from the Managing Director', 'description' => 'A message from the Managing Director of DHL.'],
        'media' => ['label' => 'Media', 'title' => 'Media coverage', 'description' => 'News and press coverage about DHL.'],
        'gallery' => ['label' => 'Gallery', 'title' => 'Gallery', 'description' => 'Photos and videos from DHL projects and events.'],
        'career' => ['label' => 'Career', 'title' => 'Careers', 'description' => 'Open positions at DHL.'],
        'contact' => ['label' => 'Contact', 'title' => 'Contact us', 'description' => 'Get in touch with DHL.'],
        'directors' => ['label' => 'Directors', 'title' => 'Board of directors', 'description' => 'Meet the directors of DHL.'],
    ];

    /**
     * @return array<string, mixed>
     */
    public static function basic(string $title, bool $noindex = false): array
    {
        return [
            'title' => $title,
            'description' => null,
            'keywords' => null,
            'canonical' => null,
            'robots' => $noindex ? 'noindex,nofollow' : 'index,follow',
            'og' => [],
            'twitter_card' => 'summary_large_image',
            'breadcrumbs' => [],
            'json_ld' => null,
            'verification' => [],
        ];
    }
}
