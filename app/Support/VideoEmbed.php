<?php

namespace App\Support;

/**
 * Turns YouTube / Vimeo page URLs into privacy-friendly embed URLs.
 * Only strictly validated video ids are accepted, so arbitrary URLs can never
 * end up inside an iframe.
 */
class VideoEmbed
{
    /**
     * @return array{provider: string, id: string, embed_url: string, thumbnail_url: string|null}|null
     */
    public static function parse(?string $url): ?array
    {
        if ($url === null || $url === '') {
            return null;
        }

        $patterns = [
            'youtube' => '~^https?://(?:www\.|m\.)?(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/|live/)|youtu\.be/)([A-Za-z0-9_-]{11})(?:[?&#/].*)?$~',
            'vimeo' => '~^https?://(?:www\.|player\.)?vimeo\.com/(?:video/)?(\d{6,12})(?:[?#/].*)?$~',
        ];

        foreach ($patterns as $provider => $pattern) {
            if (preg_match($pattern, trim($url), $matches)) {
                $id = $matches[1];

                return [
                    'provider' => $provider,
                    'id' => $id,
                    'embed_url' => $provider === 'youtube'
                        ? "https://www.youtube-nocookie.com/embed/{$id}"
                        : "https://player.vimeo.com/video/{$id}?dnt=1",
                    'thumbnail_url' => $provider === 'youtube' ? "https://i.ytimg.com/vi/{$id}/hqdefault.jpg" : null,
                ];
            }
        }

        return null;
    }

    /**
     * Accept only Google Maps embed URLs for the contact map iframe.
     */
    public static function mapEmbedUrl(?string $url): ?string
    {
        if ($url === null || ! preg_match('~^https://(www\.)?google\.com/maps/embed\?[^\s"<>]+$~', trim($url))) {
            return null;
        }

        return trim($url);
    }
}
