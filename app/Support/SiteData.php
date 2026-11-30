<?php

namespace App\Support;

use App\Models\Media;
use App\Models\Menu;
use App\Models\MenuItem;
use App\Models\SocialLink;
use App\Support\Settings\SettingsRepository;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

/**
 * Site-wide data shared with every public page (brand, navigation, contact
 * details, widgets). Cached and flushed whenever the underlying content changes.
 */
class SiteData
{
    private const CACHE_KEY = 'cms.site';

    public function __construct(private SettingsRepository $settings) {}

    /**
     * @return array<string, mixed>
     */
    public function get(): array
    {
        $data = Cache::rememberForever(self::CACHE_KEY, fn (): array => $this->build());

        $data['footer']['copyright'] = str_replace('{year}', (string) now()->year, (string) $data['footer']['copyright']);

        return $data;
    }

    public static function flush(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @return array<string, mixed>
     */
    private function build(): array
    {
        $s = $this->settings->all();
        $media = Media::query()
            ->whereIn('id', array_filter([$s['logo'], $s['logo_inverse'], $s['favicon']]))
            ->get()
            ->keyBy('id');

        return [
            'name' => $s['site_name'],
            'tagline' => $s['tagline'],
            'description' => $s['site_description'],
            'logo' => $s['logo'] ? $media->get($s['logo'])?->toPayload($s['site_name']) : null,
            'logo_inverse' => $s['logo_inverse'] ? $media->get($s['logo_inverse'])?->toPayload($s['site_name']) : null,
            'favicon' => $s['favicon'] ? $media->get($s['favicon'])?->urlForWidth(192) : null,
            'contact' => [
                'email' => $s['contact_email'],
                'phone' => $s['contact_phone'],
                'phone_secondary' => $s['contact_phone_secondary'],
                'address' => $s['office_address'],
                'city' => $s['office_city'],
                'country' => $s['office_country'],
                'hours' => $s['office_hours'],
            ],
            'header' => [
                'cta_label' => $s['header_cta_label'],
                'cta_url' => $s['header_cta_url'],
                'show_phone' => (bool) $s['header_show_phone'],
            ],
            'footer' => [
                'about' => $s['footer_about'],
                'primary_heading' => $s['footer_primary_heading'],
                'secondary_heading' => $s['footer_secondary_heading'],
                'show_social' => (bool) $s['footer_show_social'],
                'copyright' => $s['copyright_text'],
            ],
            'theme' => [
                'primary' => $s['color_primary'],
                'accent' => $s['color_accent'],
                'surface' => $s['color_surface'],
            ],
            'menus' => $this->menus(),
            'social' => SocialLink::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get(['platform', 'url', 'label'])
                ->map(fn (SocialLink $link): array => [
                    'platform' => $link->platform,
                    'url' => $link->url,
                    'label' => $link->label ?: (SocialLink::PLATFORMS[$link->platform] ?? $link->platform),
                ])
                ->all(),
            'widgets' => [
                'whatsapp' => $s['whatsapp_enabled'] && $s['whatsapp_number'] ? [
                    'url' => 'https://wa.me/'.preg_replace('/\D+/', '', (string) $s['whatsapp_number'])
                        .($s['whatsapp_message'] ? '?text='.rawurlencode((string) $s['whatsapp_message']) : ''),
                    'tooltip' => $s['whatsapp_tooltip'],
                ] : null,
                'messenger' => $s['messenger_enabled'] && $s['messenger_url'] ? [
                    'url' => $s['messenger_url'],
                    'tooltip' => $s['messenger_tooltip'],
                ] : null,
                'position' => $s['widget_position'],
                'animate' => (bool) $s['widget_animate'],
                'show_mobile' => (bool) $s['widget_show_mobile'],
                'show_desktop' => (bool) $s['widget_show_desktop'],
            ],
        ];
    }

    /**
     * @return array<string, array<int, array<string, mixed>>>
     */
    private function menus(): array
    {
        $menus = Menu::query()->with('items')->get()->keyBy('location');

        return collect(Menu::LOCATIONS)
            ->mapWithKeys(fn (string $label, string $location): array => [
                $location => $this->tree($menus->has($location) ? $menus[$location]->items : collect()),
            ])
            ->all();
    }

    /**
     * @param  Collection<int, MenuItem>  $items
     * @return array<int, array<string, mixed>>
     */
    private function tree(Collection $items, ?int $parentId = null): array
    {
        return $items
            ->where('parent_id', $parentId)
            ->sortBy('sort_order')
            ->map(fn (MenuItem $item): array => [
                'id' => $item->id,
                'label' => $item->label,
                'url' => $item->url,
                'new_tab' => $item->open_in_new_tab,
                'children' => $this->tree($items, $item->id),
            ])
            ->values()
            ->all();
    }
}
