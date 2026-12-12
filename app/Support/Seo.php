<?php

namespace App\Support;

use App\Models\Config\PageContent;
use App\Models\Config\SiteSetting;
use App\Models\Properties\Project;
use Illuminate\Support\Str;

/**
 * Builds the `seo` prop: title, description, canonical URL, share image, robots
 * and structured data. app.blade.php prints it into the server HTML and
 * components/site/seo.tsx keeps it in step on client navigation.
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

    private const INDEX = 'index, follow, max-image-preview:large';

    private const NOINDEX = 'noindex, nofollow';

    /**
     * SEO for a public page (a PAGES key, or any other key with `$overrides`).
     *
     * @param  array{title?: string, description?: string|null, image?: string|null, name?: string}  $overrides
     * @return array<string, mixed>
     */
    public static function page(string $key, array $overrides = []): array
    {
        $cms = PageContent::get('seo')[$key] ?? [];
        $defaults = self::PAGES[$key] ?? ['label' => '', 'title' => '', 'description' => ''];

        $title = self::filled($cms['title'] ?? null) ?? $overrides['title'] ?? $defaults['title'];
        $name = $overrides['name'] ?? ($overrides['title'] ?? $defaults['title']);

        return self::build(
            title: $title,
            description: self::filled($cms['description'] ?? null) ?? $overrides['description'] ?? $defaults['description'],
            image: $overrides['image'] ?? null,
            breadcrumbs: $key === 'home' ? [] : [['name' => 'Home', 'url' => '/'], ['name' => $name, 'url' => '/'.request()->path()]],
        );
    }

    /**
     * @return array<string, mixed>
     */
    public static function project(Project $project): array
    {
        $name = (string) $project->getAttribute('name');
        $address = self::filled($project->getAttribute('address'));
        $location = $project->location?->getAttribute('name');
        $url = route('projects.show', $project->getAttribute('slug'));
        $image = $project->image?->getAttribute('path');
        $text = self::plain($project->getAttribute('description'));

        return self::build(
            title: $name.($location && ! Str::contains($name, $location) ? ', '.$location : ''),
            description: $text ?: $name.' by '.config('app.name').($address ? ', '.$address : ($location ? ' in '.$location : '')).'.',
            image: $image,
            canonical: $url,
            breadcrumbs: [
                ['name' => 'Home', 'url' => '/'],
                ['name' => 'Properties', 'url' => '/properties'],
                ['name' => $name, 'url' => '/'.$project->getAttribute('slug')],
            ],
            schema: [array_filter([
                '@type' => self::filled($project->details?->getAttribute('bedroom')) ? 'ApartmentComplex' : 'Place',
                '@id' => $url.'#place',
                'name' => $name,
                'url' => $url,
                'description' => $text ?: null,
                'image' => $image,
                'address' => array_filter(['@type' => 'PostalAddress', 'streetAddress' => $address, 'addressRegion' => $location, 'addressCountry' => 'BD']),
                'hasMap' => self::filled($project->getAttribute('google_map_url')),
            ])],
        );
    }

    /**
     * For pages kept out of search results, such as error pages.
     *
     * @return array<string, mixed>
     */
    public static function fallback(string $title = ''): array
    {
        return self::build(title: $title, robots: self::NOINDEX);
    }

    /**
     * @param  array<int, array{name: string, url: string}>  $breadcrumbs
     * @param  array<int, array<string, mixed>>  $schema
     * @return array<string, mixed>
     */
    private static function build(
        string $title,
        ?string $description = null,
        ?string $image = null,
        ?string $canonical = null,
        string $robots = self::INDEX,
        array $breadcrumbs = [],
        array $schema = [],
    ): array {
        $site = (string) config('app.name');
        $title = trim($title);
        $full = $title === '' ? $site : $title.' | '.$site;
        $description = Str::limit(self::plain($description), self::DESCRIPTION_MAX - 1, '…', preserveWords: true) ?: null;
        $canonical ??= url()->current();
        $image ??= self::defaultImage();
        $indexed = $robots === self::INDEX;

        if ($indexed && count($breadcrumbs) > 1) {
            $schema[] = [
                '@type' => 'BreadcrumbList',
                'itemListElement' => array_map(fn (array $crumb, int $position): array => [
                    '@type' => 'ListItem', 'position' => $position + 1, 'name' => $crumb['name'], 'item' => url($crumb['url']),
                ], $breadcrumbs, array_keys($breadcrumbs)),
            ];
        }

        return [
            'title' => $full,
            'description' => $description,
            'keywords' => null,
            'canonical' => $indexed ? $canonical : null,
            'robots' => $robots,
            'og' => array_filter([
                'title' => $full,
                'description' => $description,
                'url' => $canonical,
                'image' => $image,
                'type' => 'website',
                'site_name' => $site,
            ]),
            'twitter_card' => $image ? 'summary_large_image' : 'summary',
            'breadcrumbs' => $breadcrumbs,
            'json_ld' => $indexed
                ? (string) json_encode(
                    ['@context' => 'https://schema.org', '@graph' => [self::organization(), ...$schema]],
                    JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE,
                )
                : null,
            'verification' => [],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function organization(): array
    {
        $settings = SiteSetting::query()->find(1);
        $address = self::filled($settings?->getAttribute('office_address'));

        return array_filter([
            '@type' => 'HomeAndConstructionBusiness',
            '@id' => route('home').'#organization',
            'name' => config('app.name'),
            'url' => route('home'),
            'logo' => $settings?->getAttribute('logo') ? asset('storage/branding/'.$settings->getAttribute('logo')) : null,
            'image' => self::defaultImage(),
            'telephone' => self::filled($settings?->getAttribute('header_phone')),
            'email' => self::filled($settings?->getAttribute('footer_email')),
            'address' => $address ? ['@type' => 'PostalAddress', 'streetAddress' => $address, 'addressCountry' => 'BD'] : null,
            'sameAs' => array_values(array_filter(array_map(
                fn (string $key): ?string => self::filled($settings?->getAttribute($key)),
                ['facebook_url', 'instagram_url', 'linkedin_url', 'youtube_url', 'x_url'],
            ))),
        ]);
    }

    private static function defaultImage(): ?string
    {
        $hero = PageContent::get('about_page')['hero_image'] ?? null;

        return $hero ? asset('storage/about/'.$hero) : null;
    }

    /** Strips tags and collapses whitespace from rich or multi-line text. */
    private static function plain(?string $text): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags((string) $text), ENT_QUOTES | ENT_HTML5)));
    }

    private static function filled(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }
}
