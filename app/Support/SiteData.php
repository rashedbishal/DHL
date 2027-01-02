<?php

namespace App\Support;

use App\Models\Config\SiteSetting;
use Illuminate\Support\Facades\Storage;

/**
 * Site-wide data shared with every page: brand, navigation, contact details and
 * chat links. Contact and brand values come from the CMS site settings; the
 * menus are fixed here.
 */
class SiteData
{
    private const HEADER_MENU = [
        ['About Us', '/about'],
        ['Properties', '/properties', [['Upcoming', '/upcoming'], ['Ongoing', '/ongoing'], ['Handover', '/handover']]],
        ['Services', '/services'],
        ['Directors', '/directors'],
        ['Media & Gallery', '/media', [['Media', '/media'], ['Gallery', '/gallery']]],
        ['Contact Us', '/contact', [['Career', '/career'], ['Customer Inquiry', '/contact']]],
        ["MD's Message", '/managing-director'],
    ];

    private const FOOTER_PRIMARY = [
        ['Home', '/'], ['About Us', '/about'], ['Gallery', '/gallery'], ['Contact', '/contact'], ['Career', '/career'],
    ];

    private const FOOTER_SECONDARY = [
        ['Handover', '/handover'], ['Ongoing', '/ongoing'], ['Upcoming', '/upcoming'], ['All Projects', '/properties'],
    ];

    private const FOOTER_LEGAL = [
        ['Privacy Policy', '/privacy-policy'], ['Terms of Service', '/terms-of-service'], ['Refund Policy', '/refund-policy'],
    ];

    /**
     * @return array<string, mixed>
     */
    public function get(): array
    {
        $settings = SiteSetting::query()->find(1) ?? new SiteSetting;
        $name = (string) config('app.name');

        return [
            'name' => $name,
            'tagline' => null,
            'description' => null,
            'logo' => $this->image($settings->logo, $name),
            'favicon' => null,
            'contact' => [
                'email' => $settings->footer_email,
                'phone' => $settings->header_phone,
                'phone_secondary' => $settings->footer_phone,
                'address' => $settings->office_address,
                'city' => null,
                'country' => null,
                'hours' => $settings->office_hours,
            ],
            'header' => ['cta_label' => 'Contact us', 'cta_url' => '/contact', 'show_phone' => true],
            'footer' => [
                'about' => $settings->footer_about,
                'primary_heading' => 'Quick links',
                'secondary_heading' => 'Properties',
                'show_social' => true,
                'trade_license' => $settings->trade_license_number,
                'copyright' => str_replace('{year}', (string) now()->year, (string) ($settings->copyright_text ?? '© {year} '.$name)),
            ],
            'menus' => [
                'header' => $this->menu(self::HEADER_MENU),
                'footer_primary' => $this->menu(self::FOOTER_PRIMARY),
                'footer_secondary' => $this->menu(self::FOOTER_SECONDARY),
                'footer_legal' => $this->menu(self::FOOTER_LEGAL),
            ],
            'social' => $this->social($settings),
            'widgets' => [
                'whatsapp' => $settings->whatsapp_number ? [
                    'url' => 'https://wa.me/'.preg_replace('/\D+/', '', $settings->whatsapp_number)
                        .'?text='.rawurlencode('Hello! I would like to inquire about your properties.'),
                    'tooltip' => 'Chat with us on WhatsApp',
                ] : null,
                'messenger' => $settings->messenger_link ? [
                    'url' => str_starts_with($settings->messenger_link, 'http') ? $settings->messenger_link : 'https://m.me/'.$settings->messenger_link,
                    'tooltip' => 'Chat with us on Messenger',
                ] : null,
                'position' => 'right',
                'animate' => true,
                'show_mobile' => true,
                'show_desktop' => true,
            ],
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function image(?string $file, string $alt): ?array
    {
        $path = $file ? Storage::disk('public')->path('branding/'.$file) : null;
        $size = $path && is_file($path) ? getimagesize($path) : false;

        return $file ? [
            'id' => 0,
            'type' => 'image',
            'url' => asset('storage/branding/'.$file),
            'srcset' => null,
            'alt' => $alt,
            'width' => $size ? $size[0] : null,
            'height' => $size ? $size[1] : null,
            'mime_type' => 'image/webp',
            'name' => $file,
        ] : null;
    }

    /**
     * @param  array<int, array{0: string, 1: string, 2?: array<int, array{0: string, 1: string}>}>  $items
     * @return array<int, array<string, mixed>>
     */
    private function menu(array $items): array
    {
        return array_map(fn (array $item): array => [
            'id' => crc32($item[0].$item[1]),
            'label' => $item[0],
            'url' => $item[1],
            'new_tab' => false,
            'children' => $this->menu($item[2] ?? []),
        ], $items);
    }

    /**
     * @return array<int, array{platform: string, url: string, label: string}>
     */
    private function social(SiteSetting $settings): array
    {
        $links = [
            'facebook' => ['Facebook', $settings->facebook_url],
            'instagram' => ['Instagram', $settings->instagram_url],
            'linkedin' => ['LinkedIn', $settings->linkedin_url],
            'youtube' => ['YouTube', $settings->youtube_url],
            'x' => ['X', $settings->x_url],
        ];

        $social = [];

        foreach ($links as $platform => [$label, $url]) {
            if ($url) {
                $social[] = ['platform' => $platform, 'url' => $url, 'label' => $label];
            }
        }

        return $social;
    }
}
