<?php

namespace App\Models\Config;

use Illuminate\Database\Eloquent\Model;

class PageContent extends Model
{
    /** Content sections editable from the CMS. `seo` maps App\Services\Seo::PAGES keys to {title, description} overrides. */
    public const KEYS = ['about_page', 'home_about', 'company_stats', 'seo'];

    /** About page images uploadable from the CMS: content field => filename prefix (stored under storage/about). */
    public const ABOUT_IMAGES = [
        'md_image' => 'md',
        'hero_image' => 'hero',
        'story_image' => 'story',
    ];

    protected $fillable = [
        'key',
        'content',
    ];

    protected $casts = [
        'content' => 'array',
    ];

    /** @return array<string, mixed> */
    public static function get(string $key): array
    {
        return static::where('key', $key)->value('content') ?? [];
    }
}
