<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Config\PageContent;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\Field;
use App\Support\Seo;
use App\Support\ServiceIcons;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** The editable text of the Home and About pages, the statistics and SEO. */
class PageContentController extends Controller
{
    use SavesContent;

    private const MD_MESSAGE = ['md_message_heading', 'md_message_greeting', 'md_message_body', 'md_message_signoff'];

    private const TITLES = [
        'home_about' => ['Home page', 'Text shown on the home page.'],
        'about_page' => ['About page', 'The About page and the Managing Director’s message.'],
        'company_stats' => ['Statistics', 'The figures shown on the About and home pages.'],
        'seo' => ['SEO', 'The title and description search engines and social media show. Leave a field empty for the default.'],
    ];

    public function edit(string $key): Response
    {
        $content = PageContent::get($key);
        [$title, $description] = self::TITLES[$key];

        [$groups, $values] = match ($key) {
            'home_about' => $this->homeForm($content),
            'about_page' => $this->aboutForm($content),
            'company_stats' => $this->statsForm($content),
            'seo' => $this->seoForm($content),
            default => abort(404),
        };

        return $this->editor(
            ['title' => $title, 'singular' => $title, 'description' => $description, 'index' => null],
            ['id' => $key, 'title' => $title],
            $groups,
            $values,
            route('admin.page-content.update', $key, absolute: false),
        );
    }

    public function update(Request $request, string $key): RedirectResponse
    {
        $validated = $request->validate($this->rules($key));
        $section = PageContent::firstOrNew(['key' => $key]);

        $this->attempt(function () use ($request, $key, $validated, $section): void {
            $section->setAttribute('content', match ($key) {
                'home_about' => [...$validated, 'hero_headline' => trim((string) ($validated['hero_headline'] ?? ''))],
                'about_page' => $this->aboutContent($request, $validated, (array) $section->getAttribute('content')),
                'company_stats' => $validated,
                default => $this->seoContent($validated),
            });
            $section->save();
        }, 'Saved.');

        return back();
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function rules(string $key): array
    {
        $text = ['required', 'string', FieldLimits::max('page.text')];
        $long = ['required', 'string', FieldLimits::max('page.long')];
        $optional = fn (string $limit): array => ['nullable', 'string', FieldLimits::max($limit)];
        $value = ['required', 'string', FieldLimits::max('page.stat_value')];
        $label = ['required', 'string', FieldLimits::max('page.stat_label')];
        $photo = ImageOptimizer::rules();

        return match ($key) {
            'company_stats' => [
                'stats' => ['required', 'array', 'size:4'],
                'stats.*.value' => $value,
                'stats.*.label' => $label,
                'search_stats' => ['required', 'array', 'size:4'],
                'search_stats.*.value' => $value,
                'search_stats.*.label' => $label,
            ],
            'about_page' => [
                'hero_title' => $text,
                'hero_subtitle' => $long,
                'hero_credentials' => $optional('page.text'),
                'hero_image_file' => $photo,
                'story_image_file' => $photo,
                'story_heading' => $text,
                'story_paragraph_1' => $long,
                'story_paragraph_2' => $long,
                'years_value' => $value,
                'years_label' => $label,
                'values_heading' => $text,
                'values_intro' => $long,
                'values' => ['required', 'array', 'size:3'],
                'values.*.icon' => ['nullable', Rule::in(array_keys(ServiceIcons::OPTIONS))],
                'values.*.title' => $text,
                'values.*.description' => $long,
                'md_title' => $text,
                'md_name' => $optional('page.text'),
                'md_summary' => $long,
                'md_image_file' => $photo,
                'cta_heading' => $text,
                'cta_text' => $long,
                'md_message_heading' => $optional('page.md_message_heading'),
                'md_message_greeting' => $optional('page.text'),
                'md_message_body' => $optional('page.md_message_body'),
                'md_message_signoff' => $optional('page.md_message_signoff'),
            ],
            'home_about' => [
                'hero_headline' => $optional('page.hero_headline'),
                'heading' => $text,
                'intro' => $long,
                'services' => ['required', 'array', 'size:4'],
                'services.*.title' => $text,
                'services.*.description' => $long,
                'why_heading' => $text,
                'why_text' => $long,
                'features' => ['required', 'array', 'size:4'],
                'features.*.stat' => ['required', 'string', FieldLimits::max('page.feature_stat')],
                'features.*.title' => $text,
                'features.*.description' => $long,
                'cta_heading' => $text,
                'cta_text' => $long,
            ],
            default => collect(Seo::PAGES)->keys()->flatMap(fn (string $page): array => [
                "{$page}_title" => $optional('page.seo_title'),
                "{$page}_description" => $optional('page.seo_description'),
            ])->all(),
        };
    }

    /**
     * @param  array<string, mixed>  $validated
     * @param  array<string, mixed>  $current
     * @return array<string, mixed>
     */
    private function aboutContent(Request $request, array $validated, array $current): array
    {
        $content = $validated;
        $content['story_paragraphs'] = [$content['story_paragraph_1'], $content['story_paragraph_2']];
        unset($content['story_paragraph_1'], $content['story_paragraph_2']);

        foreach (['md_name', 'hero_credentials', ...self::MD_MESSAGE] as $field) {
            $content[$field] = trim((string) ($content[$field] ?? ''));
        }

        // Keep the current photo unless a new one is uploaded.
        foreach (PageContent::ABOUT_IMAGES as $field => $prefix) {
            unset($content[$field.'_file']);
            $previous = $current[$field] ?? null;
            $content[$field] = $previous;

            if ($file = $request->file($field.'_file')) {
                $content[$field] = $this->storeImage($file, 'about', $prefix, $field === 'hero_image' ? 1920 : 1200);
                $this->deleteFile('about', $previous);
            }
        }

        return $content;
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, array{title: string, description: string}>
     */
    private function seoContent(array $validated): array
    {
        return collect(Seo::PAGES)->keys()->mapWithKeys(fn (string $page): array => [$page => [
            'title' => trim((string) ($validated["{$page}_title"] ?? '')),
            'description' => trim((string) ($validated["{$page}_description"] ?? '')),
        ]])->all();
    }

    /**
     * A list whose number of rows is set by the page's layout.
     *
     * @param  array<int, array<int|string, mixed>>  $fields
     * @return array<int|string, mixed>
     */
    private function fixedRows(string $name, string $label, int $rows, array $fields): array
    {
        return Field::make('repeater', $name, $label, fields: $fields, fixed: true, max_items: $rows);
    }

    /**
     * @param  array<string, mixed>  $content
     * @return array{array<int, array<string, mixed>>, array<string, mixed>}
     */
    private function homeForm(array $content): array
    {
        $text = fn (string $name, string $label): array => Field::make('text', $name, $label, 'page.text', true);
        $long = fn (string $name, string $label): array => Field::make('textarea', $name, $label, 'page.long', true);
        $card = [$text('title', 'Title'), $long('description', 'Description')];

        return [
            [
                ['title' => 'Banner', 'fields' => [Field::make('text', 'hero_headline', 'Headline', 'page.hero_headline')]],
                ['title' => 'About section', 'fields' => [$text('heading', 'Heading'), $long('intro', 'Introduction')]],
                ['title' => 'Service cards', 'fields' => [$this->fixedRows('services', 'Service', 4, $card)]],
                ['title' => 'Why work with us', 'fields' => [
                    $text('why_heading', 'Heading'),
                    $long('why_text', 'Text'),
                    $this->fixedRows('features', 'Card', 4, [Field::make('text', 'stat', 'Highlight', 'page.feature_stat', true), ...$card]),
                ]],
                ['title' => 'Call to action', 'fields' => [$text('cta_heading', 'Heading'), $long('cta_text', 'Text')]],
            ],
            collect(['hero_headline', 'heading', 'intro', 'services', 'why_heading', 'why_text', 'features', 'cta_heading', 'cta_text'])
                ->mapWithKeys(fn (string $key): array => [$key => $content[$key] ?? (in_array($key, ['services', 'features'], true) ? array_fill(0, 4, []) : '')])
                ->all(),
        ];
    }

    /**
     * @param  array<string, mixed>  $content
     * @return array{array<int, array<string, mixed>>, array<string, mixed>}
     */
    private function aboutForm(array $content): array
    {
        $text = fn (string $name, string $label, bool $required = true): array => Field::make('text', $name, $label, 'page.text', $required);
        $long = fn (string $name, string $label): array => Field::make('textarea', $name, $label, 'page.long', true);
        $photo = fn (string $field, string $label, string $spec): array => Field::image(
            $field.'_file', $label, $spec, ImageOptimizer::UPLOAD_KB,
            empty($content[$field]) ? null : asset('storage/about/'.$content[$field]),
            accept: 'image/jpeg,image/png,image/webp',
        );
        $value = Field::make('text', 'years_value', 'Badge figure', 'page.stat_value', true);
        $label = Field::make('text', 'years_label', 'Badge label', 'page.stat_label', true);

        $groups = [
            ['title' => 'Banner', 'fields' => [
                $text('hero_title', 'Headline'), $long('hero_subtitle', 'Sub-line'),
                $text('hero_credentials', 'Credentials line', false), $photo('hero_image', 'Background image', 'aboutHero'),
            ]],
            ['title' => 'Our story', 'fields' => [
                $text('story_heading', 'Heading'), $long('story_paragraph_1', 'Paragraph 1'), $long('story_paragraph_2', 'Paragraph 2'),
                $value, $label, $photo('story_image', 'Image', 'aboutStory'),
            ]],
            ['title' => 'Managing Director', 'fields' => [
                $text('md_title', 'Designation'), $text('md_name', 'Name', false), $long('md_summary', 'Summary'), $photo('md_image', 'Photo', 'mdPhoto'),
            ]],
            ['title' => 'Managing Director’s message', 'fields' => [
                Field::make('text', 'md_message_heading', 'Heading', 'page.md_message_heading'),
                $text('md_message_greeting', 'Greeting', false),
                Field::make('textarea', 'md_message_body', 'Message', 'page.md_message_body'),
                Field::make('textarea', 'md_message_signoff', 'Sign-off', 'page.md_message_signoff'),
            ]],
            ['title' => 'Our values', 'fields' => [
                $text('values_heading', 'Heading'), $long('values_intro', 'Introduction'),
                $this->fixedRows('values', 'Value', 3, [Field::select('icon', 'Icon', ServiceIcons::OPTIONS), $text('title', 'Title'), $long('description', 'Description')]),
            ]],
            ['title' => 'Call to action', 'fields' => [$text('cta_heading', 'Heading'), $long('cta_text', 'Text')]],
        ];

        $values = [];

        foreach (['hero_title', 'hero_subtitle', 'hero_credentials', 'story_heading', 'years_value', 'years_label', 'md_title', 'md_name', 'md_summary', ...self::MD_MESSAGE, 'values_heading', 'values_intro', 'cta_heading', 'cta_text'] as $key) {
            $values[$key] = (string) ($content[$key] ?? '');
        }

        $values['story_paragraph_1'] = (string) ($content['story_paragraphs'][0] ?? '');
        $values['story_paragraph_2'] = (string) ($content['story_paragraphs'][1] ?? '');
        $values['values'] = ServiceIcons::forValues($content['values'] ?? array_fill(0, 3, []));

        return [$groups, [...$values, 'hero_image_file' => null, 'story_image_file' => null, 'md_image_file' => null]];
    }

    /**
     * @param  array<string, mixed>  $content
     * @return array{array<int, array<string, mixed>>, array<string, mixed>}
     */
    private function statsForm(array $content): array
    {
        $fields = [
            Field::make('text', 'value', 'Figure', 'page.stat_value', true),
            Field::make('text', 'label', 'Label', 'page.stat_label', true),
        ];

        return [
            [
                ['title' => 'Company statistics', 'description' => 'About page and the home About section.', 'fields' => [$this->fixedRows('stats', 'Statistic', 4, $fields)]],
                ['title' => 'Search section statistics', 'description' => 'Home page, beside the project search.', 'fields' => [$this->fixedRows('search_stats', 'Statistic', 4, $fields)]],
            ],
            ['stats' => $content['stats'] ?? array_fill(0, 4, []), 'search_stats' => $content['search_stats'] ?? array_fill(0, 4, [])],
        ];
    }

    /**
     * @param  array<string, mixed>  $content
     * @return array{array<int, array<string, mixed>>, array<string, mixed>}
     */
    private function seoForm(array $content): array
    {
        $groups = [];
        $values = [];

        foreach (Seo::PAGES as $page => $defaults) {
            $groups[] = ['title' => $defaults['label'], 'fields' => [
                Field::make('text', "{$page}_title", 'Page title', 'page.seo_title', placeholder: $defaults['title']),
                Field::make('textarea', "{$page}_description", 'Meta description', 'page.seo_description', placeholder: $defaults['description']),
            ]];
            $values["{$page}_title"] = (string) ($content[$page]['title'] ?? '');
            $values["{$page}_description"] = (string) ($content[$page]['description'] ?? '');
        }

        return [$groups, $values];
    }
}
