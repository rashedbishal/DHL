<?php

namespace App\Cms;

use App\Http\Resources\PostCardResource;
use App\Http\Resources\ProjectCardResource;
use App\Http\Resources\PropertyCardResource;
use App\Models\Faq;
use App\Models\Gallery;
use App\Models\Location;
use App\Models\Media;
use App\Models\Page;
use App\Models\PageSection;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Service;
use App\Models\TeamMember;
use App\Models\Testimonial;
use App\Models\Video;
use App\Services\PropertySearch;
use App\Services\Seo\StructuredData;
use App\Support\Markdown;
use App\Support\Settings\SettingsRepository;
use App\Support\VideoEmbed;
use Illuminate\Support\Collection;

/**
 * Resolves a page's stored sections into render-ready props for the frontend.
 */
class SectionHydrator
{
    /** @var array<int, array<string, mixed>> */
    private array $schema = [];

    /** @var Collection<int, Media> */
    private Collection $media;

    public function __construct(private SectionRegistry $registry, private SettingsRepository $settings)
    {
        $this->media = collect();
    }

    /**
     * @return array{sections: array<int, array{id: int, type: string, data: array<string, mixed>}>, schema: array<int, array<string, mixed>>}
     */
    public function hydrate(Page $page): array
    {
        $this->schema = [];

        $sections = $page->sections
            ->filter(fn (PageSection $section): bool => $section->is_enabled && $this->registry->has($section->type))
            ->values();

        $mediaIds = $sections
            ->flatMap(fn (PageSection $section): array => $this->registry->mediaIds($section->type, $section->data ?? []))
            ->unique()
            ->values();

        $this->media = Media::query()->whereIn('id', $mediaIds)->get()->keyBy('id');

        $hydrated = $sections->map(fn (PageSection $section): array => [
            'id' => $section->id,
            'type' => $section->type,
            'data' => $this->hydrateSection($section->type, $this->registry->sanitize($section->type, $section->data ?? [])),
        ])->all();

        return ['sections' => $hydrated, 'schema' => $this->schema];
    }

    /**
     * Whether the page's first enabled section is a hero (lets the header float over it).
     */
    public static function startsWithHero(Page $page): bool
    {
        return $page->sections->first(fn (PageSection $section): bool => $section->is_enabled)?->type === 'hero';
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function hydrateSection(string $type, array $data): array
    {
        $data = $this->resolveFields($this->registry->fields($type), $data);

        return [...$data, ...$this->dynamicData($type, $data)];
    }

    /**
     * Replace media ids with payloads and render Markdown fields.
     *
     * @param  array<int, Field>  $fields
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function resolveFields(array $fields, array $data): array
    {
        foreach ($fields as $field) {
            $value = $data[$field->name] ?? null;

            $data[$field->name] = match ($field->type) {
                'image', 'video', 'document' => $value ? $this->media->get($value)?->toPayload() : null,
                'images' => collect((array) $value)->map(fn (int $id): ?array => $this->media->get($id)?->toPayload())->filter()->values()->all(),
                'repeater' => array_map(fn (array $row): array => $this->resolveFields($field->fields, $row), (array) $value),
                'markdown' => Markdown::toHtml($value),
                default => $value,
            };
        }

        return $data;
    }

    /**
     * Content pulled from other CMS modules for collection-style sections.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function dynamicData(string $type, array $data): array
    {
        $limit = (int) ($data['limit'] ?? 6);

        return match ($type) {
            'hero' => ['search_options' => ($data['show_search'] ?? false) ? $this->searchOptions() : null],
            'property_search' => ['search_options' => $this->searchOptions()],
            'properties' => ['items' => $this->properties($data, $limit)],
            'services' => ['items' => Service::query()->published()->with('image')->limit($limit)->get()
                ->map(fn (Service $service): array => [
                    'id' => $service->id,
                    'title' => $service->title,
                    'summary' => $service->summary,
                    'icon' => $service->icon,
                    'url' => $service->publicPath(),
                    'image' => $service->image?->toPayload($service->title),
                ])->all()],
            'projects' => ['items' => ProjectCardResource::collection(
                Project::query()->published()
                    ->when($data['featured_only'] ?? false, fn ($query) => $query->where('is_featured', true))
                    ->with(['coverImage', 'location'])
                    ->orderBy('sort_order')->orderByDesc('id')
                    ->limit($limit)->get()
            )->resolve()],
            'locations' => ['items' => $this->locations($limit)],
            'testimonials' => ['items' => Testimonial::query()->published()->with('photo')->limit($limit)->get()
                ->map(fn (Testimonial $testimonial): array => [
                    'id' => $testimonial->id,
                    'quote' => $testimonial->quote,
                    'author_name' => $testimonial->author_name,
                    'author_title' => $testimonial->author_title,
                    'photo' => $testimonial->photo?->toPayload($testimonial->author_name),
                ])->all()],
            'gallery' => ['items' => $this->gallery($data['gallery_id'] ?? null)],
            'videos' => ['items' => $this->videos($limit)],
            'faq' => ['items' => Faq::query()->published()
                ->when($data['category'] ?? null, fn ($query, $category) => $query->where('category', $category))
                ->limit($limit)->get(['id', 'question', 'answer'])
                ->map(fn (Faq $faq): array => ['id' => $faq->id, 'question' => $faq->question, 'answer_html' => Markdown::toHtml($faq->answer)])
                ->all()],
            'team' => ['items' => TeamMember::query()->published()->with('photo')->get()
                ->map(fn (TeamMember $member): array => [
                    'id' => $member->id,
                    'name' => $member->name,
                    'position' => $member->position,
                    'bio' => $member->bio,
                    'email' => $member->email,
                    'phone' => $member->phone,
                    'linkedin_url' => $member->linkedin_url,
                    'photo' => $member->photo?->toPayload($member->name),
                ])->all()],
            'blog' => ['items' => PostCardResource::collection(
                Post::query()->published()->with(['coverImage', 'category'])->latest('published_at')->limit($limit)->get()
            )->resolve()],
            'contact' => ['map_embed_url' => ($data['show_map'] ?? false) ? VideoEmbed::mapEmbedUrl($this->settings->get('map_embed_url')) : null],
            default => [],
        };
    }

    /**
     * Featured locations with listing counts that include their sub-locations.
     *
     * @return array<int, array<string, mixed>>
     */
    private function locations(int $limit): array
    {
        $counts = Location::publishedPropertyCounts();

        return Location::query()
            ->where('is_featured', true)
            ->with('image')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->limit($limit)
            ->get()
            ->map(fn (Location $location): array => [
                'id' => $location->id,
                'name' => $location->name,
                'url' => $location->publicPath(),
                'properties_count' => $counts[$location->id] ?? 0,
                'image' => $location->image?->toPayload($location->name),
            ])
            ->all();
    }

    /**
     * Options for the property search panel.
     *
     * @return array{types: array<int, array{value: string, label: string}>, locations: array<int, array{value: string, label: string}>}
     */
    private function searchOptions(): array
    {
        return [
            'types' => PropertyType::query()->orderBy('sort_order')->orderBy('name')->get(['name', 'slug'])
                ->map(fn (PropertyType $type): array => ['value' => $type->slug, 'label' => $type->name])->all(),
            'locations' => Location::query()->whereIn('type', ['city', 'area'])->orderBy('name')->get(['name', 'slug'])
                ->map(fn (Location $location): array => ['value' => $location->slug, 'label' => $location->name])->all(),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<int, array<string, mixed>>
     */
    private function properties(array $data, int $limit): array
    {
        $query = Property::query()->published()->with(PropertySearch::CARD_RELATIONS);

        match ($data['source'] ?? 'featured') {
            'featured' => $query->where('is_featured', true)->latest('published_at'),
            'sale' => $query->where('listing_type', 'sale')->latest('published_at'),
            'rent' => $query->where('listing_type', 'rent')->latest('published_at'),
            default => $query->latest('published_at'),
        };

        if (! empty($data['property_type_id'])) {
            $query->where('property_type_id', $data['property_type_id']);
        }

        return PropertyCardResource::collection($query->orderByDesc('id')->limit($limit)->get())->resolve();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function gallery(?int $galleryId): array
    {
        $gallery = $galleryId ? Gallery::query()->published()->with('images')->find($galleryId) : null;

        return $gallery?->images->map(fn (Media $media): array => [
            ...$media->toPayload($gallery->title),
            'caption' => $media->pivot->caption ?? null,
        ])->values()->all() ?? [];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function videos(int $limit): array
    {
        return Video::query()->published()->with(['media', 'thumbnail'])->limit($limit)->get()
            ->map(function (Video $video): array {
                $embed = VideoEmbed::parse($video->external_url);
                $node = StructuredData::video($video, $embed['embed_url'] ?? null);

                if ($node !== null) {
                    $this->schema[] = $node;
                }

                return [
                    'id' => $video->id,
                    'title' => $video->title,
                    'description' => $video->description,
                    'source' => $video->media ? 'upload' : ($embed['provider'] ?? null),
                    'url' => $video->media?->url() ?? ($embed['embed_url'] ?? null),
                    'mime_type' => $video->media?->mime_type,
                    'thumbnail' => $video->thumbnail?->toPayload($video->title),
                    'external_thumbnail_url' => $embed['thumbnail_url'] ?? null,
                ];
            })
            ->filter(fn (array $video): bool => $video['url'] !== null)
            ->values()
            ->all();
    }
}
