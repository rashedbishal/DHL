<?php

namespace App\Services\Seo;

use App\Models\Media;
use App\Models\SeoMeta;
use App\Support\Settings\SettingsRepository;
use Illuminate\Support\Str;

/**
 * Builds the SEO payload for a public page: title, meta description, canonical
 * URL, robots directives, Open Graph / Twitter tags, breadcrumbs and JSON-LD.
 */
class SeoBuilder
{
    private string $title = '';

    private bool $appendSuffix = true;

    private ?string $description = null;

    private ?string $keywords = null;

    private ?string $canonical = null;

    private bool $index = true;

    private bool $follow = true;

    private string $ogType = 'website';

    private ?string $ogTitle = null;

    private ?string $ogDescription = null;

    private ?Media $image = null;

    private ?string $imageAlt = null;

    /** @var array<int, array{name: string, url: string}> */
    private array $breadcrumbs = [];

    /** @var array<int, array<string, mixed>> */
    private array $graph = [];

    public function __construct(private SettingsRepository $settings) {}

    public static function make(string $title): self
    {
        return app(self::class)->title($title);
    }

    public function title(string $title, bool $appendSuffix = true): self
    {
        $this->title = $title;
        $this->appendSuffix = $appendSuffix;

        return $this;
    }

    public function description(?string $description): self
    {
        if ($description !== null && trim($description) !== '') {
            $this->description = Str::limit(trim(preg_replace('/\s+/', ' ', strip_tags($description)) ?? ''), 160);
        }

        return $this;
    }

    public function keywords(?string $keywords): self
    {
        $this->keywords = $keywords ?: $this->keywords;

        return $this;
    }

    public function canonical(?string $url): self
    {
        $this->canonical = $url;

        return $this;
    }

    public function noindex(bool $noindex = true): self
    {
        $this->index = ! $noindex;

        return $this;
    }

    public function type(string $ogType): self
    {
        $this->ogType = $ogType;

        return $this;
    }

    public function image(?Media $image, ?string $alt = null): self
    {
        if ($image !== null) {
            $this->image = $image;
            $this->imageAlt = $alt ?? $image->alt;
        }

        return $this;
    }

    /**
     * @param  array<int, array{name: string, url: string}>  $breadcrumbs
     */
    public function breadcrumbs(array $breadcrumbs): self
    {
        $this->breadcrumbs = $breadcrumbs;

        return $this;
    }

    /**
     * Add a JSON-LD node to the page graph.
     *
     * @param  array<string, mixed>|null  $node
     */
    public function schema(?array $node): self
    {
        if ($node !== null) {
            $this->graph[] = $node;
        }

        return $this;
    }

    /**
     * Apply per-record overrides managed in the CMS.
     */
    public function withMeta(?SeoMeta $meta): self
    {
        if ($meta === null) {
            return $this;
        }

        if ($meta->meta_title) {
            $this->title($meta->meta_title, false);
        }

        $this->description($meta->meta_description);
        $this->keywords($meta->meta_keywords);

        if ($meta->canonical_url) {
            $this->canonical = $meta->canonical_url;
        }

        $this->index = $this->index && $meta->robots_index;
        $this->follow = $meta->robots_follow;
        $this->ogTitle = $meta->og_title ?: null;
        $this->ogDescription = $meta->og_description ?: null;

        if ($meta->og_image_id !== null && $meta->relationLoaded('ogImage') && $meta->ogImage !== null) {
            $this->image($meta->ogImage);
        } elseif ($meta->og_image_id !== null) {
            $this->image(Media::query()->whereKey($meta->og_image_id)->first());
        }

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        $siteName = (string) $this->settings->get('site_name');
        $suffix = $this->settings->get('seo_title_suffix') ?: '| '.$siteName;
        $fullTitle = $this->appendSuffix && $this->title !== '' && $this->title !== $siteName
            ? $this->title.' '.$suffix
            : ($this->title ?: $siteName);

        $description = $this->description
            ?? Str::limit((string) ($this->settings->get('seo_default_description') ?: $this->settings->get('site_description')), 160);

        $canonical = $this->canonical ?? url()->current();
        $indexable = $this->index && $this->settings->get('seo_allow_indexing', true);

        $image = $this->image;

        if ($image === null && $this->settings->get('seo_default_image')) {
            $image = Media::query()->whereKey($this->settings->get('seo_default_image'))->first();
        }

        $imageUrl = $image ? $this->absolute($image->urlForWidth(1200)) : null;

        if ($this->breadcrumbs !== []) {
            $this->graph[] = StructuredData::breadcrumbList($this->breadcrumbs);
        }

        return [
            'title' => $fullTitle,
            'description' => $description ?: null,
            'keywords' => $this->keywords,
            'canonical' => $canonical,
            'robots' => ($indexable ? 'index' : 'noindex').','.($this->follow ? 'follow' : 'nofollow').($indexable ? ',max-image-preview:large' : ''),
            'og' => array_filter([
                'type' => $this->ogType,
                'site_name' => $siteName,
                'title' => $this->ogTitle ?? ($this->title ?: $siteName),
                'description' => $this->ogDescription ?? $description,
                'url' => $canonical,
                'image' => $imageUrl,
                'image_alt' => $image ? ($this->imageAlt ?: $image->alt ?: $this->title) : null,
                'locale' => str_replace('-', '_', app()->getLocale()),
            ]),
            'twitter_card' => $imageUrl ? 'summary_large_image' : 'summary',
            'breadcrumbs' => $this->breadcrumbs,
            'json_ld' => $this->graph === [] ? null : StructuredData::encode($this->graph),
            'verification' => array_filter([
                'google' => $this->settings->get('google_site_verification'),
                'bing' => $this->settings->get('bing_site_verification'),
            ]),
        ];
    }

    private function absolute(string $url): string
    {
        return Str::startsWith($url, ['http://', 'https://']) ? $url : url()->to($url);
    }
}
