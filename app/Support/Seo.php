<?php

namespace App\Support;

/**
 * The `seo` prop read by the public pages.
 */
class Seo
{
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
