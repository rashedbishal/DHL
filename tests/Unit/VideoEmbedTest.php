<?php

use App\Support\VideoEmbed;

test('youtube and vimeo urls become privacy friendly embeds', function (string $url, string $embed) {
    expect(VideoEmbed::parse($url)['embed_url'])->toBe($embed);
})->with([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?t=10', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
    ['https://vimeo.com/76979871', 'https://player.vimeo.com/video/76979871?dnt=1'],
]);

test('other urls are never embedded', function (?string $url) {
    expect(VideoEmbed::parse($url))->toBeNull();
})->with([
    'https://evil.example.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com.evil.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'javascript:alert(1)',
    null,
]);

test('only google maps embed urls are accepted for the contact map', function () {
    expect(VideoEmbed::mapEmbedUrl('https://www.google.com/maps/embed?pb=!1m18'))->toBe('https://www.google.com/maps/embed?pb=!1m18')
        ->and(VideoEmbed::mapEmbedUrl('https://evil.example.com/maps/embed?pb=1'))->toBeNull()
        ->and(VideoEmbed::mapEmbedUrl('https://www.google.com/maps/embed?pb="><script>'))->toBeNull();
});
