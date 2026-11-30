<?php

namespace App\Cms;

/**
 * The per-record SEO controls shown on every page, property, project, article, etc.
 */
class SeoFields
{
    /**
     * @return array<int, Field>
     */
    public static function fields(): array
    {
        return [
            Field::text('meta_title', 'SEO title')->max(70)->help('Shown in search results. 50–60 characters works best. Defaults to the title.'),
            Field::textarea('meta_description', 'Meta description')->max(320)->help('120–160 characters summarising the page.'),
            Field::text('meta_keywords', 'Keywords')->max(255)->help('Optional, comma separated. Most search engines ignore this.'),
            Field::url('canonical_url', 'Canonical URL')->absolute()->help('Only set this if the same content lives at another URL.'),
            Field::boolean('robots_index', 'Allow search engines to index this page')->default(true),
            Field::boolean('robots_follow', 'Allow search engines to follow links')->default(true),
            Field::text('og_title', 'Social sharing title')->max(120),
            Field::textarea('og_description', 'Social sharing description')->max(320),
            Field::image('og_image_id', 'Social sharing image')->help('1200×630px recommended. Defaults to the main image.'),
        ];
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public static function rules(): array
    {
        return collect(self::fields())->flatMap(fn (Field $field): array => $field->rules('seo'))->all();
    }

    /**
     * @return array<string, string>
     */
    public static function attributes(): array
    {
        return collect(self::fields())->flatMap(fn (Field $field): array => $field->attributes('seo'))->all();
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    public static function sanitize(array $input): array
    {
        return collect(self::fields())
            ->mapWithKeys(fn (Field $field): array => [$field->name => $field->sanitize($input[$field->name] ?? null)])
            ->all();
    }
}
