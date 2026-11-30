<?php

namespace App\Services\Seo;

use App\Enums\AreaUnit;
use App\Enums\ListingType;
use App\Enums\PropertyStatus;
use App\Models\Media;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use App\Models\SocialLink;
use App\Models\Video;
use App\Support\Markdown;
use App\Support\Settings\SettingsRepository;
use Illuminate\Support\Str;

/**
 * Schema.org JSON-LD nodes. Only properties backed by real CMS data are emitted;
 * nothing is invented (no ratings, reviews or placeholder prices).
 */
class StructuredData
{
    /**
     * Encode a graph for safe embedding inside a <script> element.
     *
     * @param  array<int, array<string, mixed>>  $graph
     */
    public static function encode(array $graph): string
    {
        return (string) json_encode(
            ['@context' => 'https://schema.org', '@graph' => $graph],
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT,
        );
    }

    public static function organizationId(): string
    {
        return url()->to('/').'#organization';
    }

    /**
     * @return array<string, mixed>
     */
    public static function organization(): array
    {
        $settings = app(SettingsRepository::class);
        $logo = $settings->get('logo') ? Media::query()->whereKey($settings->get('logo'))->first() : null;

        $address = array_filter([
            '@type' => 'PostalAddress',
            'streetAddress' => $settings->get('office_address'),
            'addressLocality' => $settings->get('office_city'),
            'addressCountry' => $settings->get('office_country'),
        ]);

        $sameAs = SocialLink::query()->where('is_active', true)->pluck('url')->all();

        return array_filter([
            '@type' => $settings->get('seo_organization_type') ?: 'RealEstateAgent',
            '@id' => self::organizationId(),
            'name' => $settings->get('site_name'),
            'description' => $settings->get('site_description'),
            'url' => url()->to('/'),
            'logo' => $logo ? url()->to($logo->url()) : null,
            'image' => $logo ? url()->to($logo->url()) : null,
            'email' => $settings->get('contact_email'),
            'telephone' => $settings->get('contact_phone'),
            'address' => count($address) > 1 ? $address : null,
            'openingHours' => null,
            'sameAs' => $sameAs ?: null,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public static function website(): array
    {
        $settings = app(SettingsRepository::class);

        return [
            '@type' => 'WebSite',
            '@id' => url()->to('/').'#website',
            'url' => url()->to('/'),
            'name' => $settings->get('site_name'),
            'publisher' => ['@id' => self::organizationId()],
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => ['@type' => 'EntryPoint', 'urlTemplate' => url()->to('/properties').'?q={search_term_string}'],
                'query-input' => 'required name=search_term_string',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function webPage(string $name, ?string $description = null, string $type = 'WebPage'): array
    {
        return array_filter([
            '@type' => $type,
            '@id' => url()->current().'#webpage',
            'url' => url()->current(),
            'name' => $name,
            'description' => $description,
            'isPartOf' => ['@id' => url()->to('/').'#website'],
        ]);
    }

    /**
     * @param  array<int, array{name: string, url: string}>  $items
     * @return array<string, mixed>
     */
    public static function breadcrumbList(array $items): array
    {
        return [
            '@type' => 'BreadcrumbList',
            'itemListElement' => collect($items)->values()->map(fn (array $item, int $index): array => [
                '@type' => 'ListItem',
                'position' => $index + 1,
                'name' => $item['name'],
                'item' => url()->to($item['url']),
            ])->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function propertyListing(Property $property): array
    {
        $images = collect([$property->thumbnail, ...$property->images])
            ->filter()
            ->unique('id')
            ->map(fn ($media): string => url()->to($media->urlForWidth(1200)))
            ->values()
            ->all();

        $isResidential = $property->bedrooms !== null || $property->bathrooms !== null;
        $unitCode = match ($property->area_unit) {
            AreaUnit::SquareFeet => 'FTK',
            AreaUnit::SquareMeters => 'MTK',
            default => null,
        };

        $place = array_filter([
            '@type' => $isResidential ? 'Accommodation' : 'Place',
            'name' => $property->title,
            'address' => array_filter([
                '@type' => 'PostalAddress',
                'streetAddress' => $property->address,
                'addressLocality' => $property->location->name,
                'addressCountry' => collect($property->location->lineage())->first()?->name,
            ]),
            'numberOfBedrooms' => $isResidential ? $property->bedrooms : null,
            'numberOfBathroomsTotal' => $isResidential ? $property->bathrooms : null,
            'floorSize' => $isResidential && $property->area !== null && $unitCode !== null
                ? ['@type' => 'QuantitativeValue', 'value' => (float) $property->area, 'unitCode' => $unitCode]
                : null,
            'yearBuilt' => $isResidential ? $property->year_built : null,
            'amenityFeature' => $isResidential && $property->amenities->isNotEmpty()
                ? $property->amenities->map(fn ($amenity): array => ['@type' => 'LocationFeatureSpecification', 'name' => $amenity->name, 'value' => true])->all()
                : null,
            'geo' => $property->latitude !== null && $property->longitude !== null
                ? ['@type' => 'GeoCoordinates', 'latitude' => (float) $property->latitude, 'longitude' => (float) $property->longitude]
                : null,
        ], fn (mixed $value): bool => $value !== null && $value !== []);

        $offer = $property->price !== null ? array_filter([
            '@type' => 'Offer',
            'price' => (float) $property->price,
            'priceCurrency' => $property->currency,
            'businessFunction' => $property->listing_type === ListingType::Rent
                ? 'http://purl.org/goodrelations/v1#LeaseOut'
                : 'http://purl.org/goodrelations/v1#Sell',
            'availability' => $property->status === PropertyStatus::Available
                ? 'https://schema.org/InStock'
                : 'https://schema.org/SoldOut',
            'url' => url()->to($property->publicPath()),
        ]) : null;

        return array_filter([
            '@type' => 'RealEstateListing',
            '@id' => url()->to($property->publicPath()).'#listing',
            'url' => url()->to($property->publicPath()),
            'name' => $property->title,
            'description' => $property->short_description ?: Markdown::excerpt($property->description, 300),
            'datePosted' => $property->published_at?->toIso8601String(),
            'dateModified' => $property->updated_at?->toIso8601String(),
            'image' => $images ?: null,
            'mainEntity' => $place,
            'offers' => $offer,
            'provider' => ['@id' => self::organizationId()],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public static function project(Project $project): array
    {
        return array_filter([
            '@type' => 'Place',
            '@id' => url()->to($project->publicPath()).'#project',
            'name' => $project->title,
            'description' => $project->short_description ?: Markdown::excerpt($project->description, 300),
            'url' => url()->to($project->publicPath()),
            'image' => $project->coverImage ? url()->to($project->coverImage->urlForWidth(1200)) : null,
            'address' => $project->address || $project->location ? array_filter([
                '@type' => 'PostalAddress',
                'streetAddress' => $project->address,
                'addressLocality' => $project->location?->name,
            ]) : null,
            'geo' => $project->latitude !== null && $project->longitude !== null
                ? ['@type' => 'GeoCoordinates', 'latitude' => (float) $project->latitude, 'longitude' => (float) $project->longitude]
                : null,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public static function blogPosting(Post $post): array
    {
        return array_filter([
            '@type' => 'BlogPosting',
            '@id' => url()->to($post->publicPath()).'#article',
            'mainEntityOfPage' => url()->to($post->publicPath()),
            'headline' => Str::limit($post->title, 110, ''),
            'description' => $post->excerpt ?: Markdown::excerpt($post->body, 200),
            'image' => $post->coverImage ? url()->to($post->coverImage->urlForWidth(1200)) : null,
            'datePublished' => $post->published_at?->toIso8601String(),
            'dateModified' => $post->updated_at?->toIso8601String(),
            'author' => $post->author ? ['@type' => 'Person', 'name' => $post->author->name] : ['@id' => self::organizationId()],
            'publisher' => ['@id' => self::organizationId()],
            'articleSection' => $post->category?->name,
            'wordCount' => str_word_count(strip_tags($post->body)),
        ]);
    }

    /**
     * VideoObject; returns null unless the required thumbnail and date exist.
     *
     * @return array<string, mixed>|null
     */
    public static function video(Video $video, ?string $embedUrl): ?array
    {
        $thumbnail = $video->thumbnail;
        $uploadDate = $video->recorded_at ?? $video->created_at;

        if ($thumbnail === null || $uploadDate === null) {
            return null;
        }

        return array_filter([
            '@type' => 'VideoObject',
            'name' => $video->title,
            'description' => $video->description ?: $video->title,
            'thumbnailUrl' => url()->to($thumbnail->urlForWidth(1200)),
            'uploadDate' => $uploadDate->toIso8601String(),
            'duration' => $video->duration_seconds ? 'PT'.$video->duration_seconds.'S' : null,
            'contentUrl' => $video->media ? url()->to($video->media->url()) : null,
            'embedUrl' => $embedUrl,
        ]);
    }
}
