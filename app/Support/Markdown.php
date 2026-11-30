<?php

namespace App\Support;

use Illuminate\Support\Str;

/**
 * Converts admin-authored Markdown into HTML that is safe to render.
 *
 * Raw HTML in the source is stripped and unsafe link schemes (javascript:,
 * data:, ...) are removed by CommonMark, so the output never carries script.
 */
class Markdown
{
    public static function toHtml(?string $markdown): string
    {
        if ($markdown === null || trim($markdown) === '') {
            return '';
        }

        return (string) Str::markdown($markdown, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
            'max_nesting_level' => 20,
        ]);
    }

    /**
     * Plain-text excerpt of Markdown content.
     */
    public static function excerpt(?string $markdown, int $limit = 160): string
    {
        $text = trim(preg_replace('/\s+/', ' ', strip_tags(self::toHtml($markdown))) ?? '');

        return Str::limit(html_entity_decode($text, ENT_QUOTES | ENT_HTML5), $limit);
    }
}
