<?php

namespace App\Support;

/**
 * The map and video fields are rendered into an <iframe>, which only works with
 * an embeddable address. These rewrite what an admin is likely to paste.
 */
class ProjectLinks
{
    public static function youtubeId(?string $value): ?string
    {
        if (! $value) {
            return $value;
        }

        $value = trim($value);

        if (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/', $value, $matches)) {
            return $matches[1];
        }

        return $value;
    }

    public static function googleMapEmbed(?string $value): ?string
    {
        if (! $value) {
            return $value;
        }

        $value = trim($value);

        if (str_contains($value, 'output=embed') || str_contains($value, '/maps/embed')) {
            return $value;
        }

        $resolved = self::resolveShortLink($value);

        if (
            preg_match('/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/', $resolved, $matches)
            || preg_match('/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/', $resolved, $matches)
            || preg_match('/@(-?\d+\.\d+),(-?\d+\.\d+)/', $resolved, $matches)
        ) {
            return "https://www.google.com/maps?q={$matches[1]},{$matches[2]}&output=embed";
        }

        return $value;
    }

    /**
     * A goo.gl short link carries no coordinates until its redirect is followed.
     * Only Google's own short-link host is fetched.
     */
    private static function resolveShortLink(string $url): string
    {
        $host = (string) parse_url($url, PHP_URL_HOST);
        $scheme = (string) parse_url($url, PHP_URL_SCHEME);

        if ($url === '' || ! in_array($scheme, ['http', 'https'], true) || ($host !== 'goo.gl' && ! str_ends_with($host, '.goo.gl'))) {
            return $url;
        }

        try {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_NOBODY => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_MAXREDIRS => 5,
                CURLOPT_TIMEOUT => 5,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_USERAGENT => 'Mozilla/5.0',
            ]);
            curl_exec($ch);

            return curl_getinfo($ch, CURLINFO_EFFECTIVE_URL) ?: $url;
        } catch (\Throwable) {
            return $url;
        }
    }
}
