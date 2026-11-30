<?php

namespace App\Cms;

use Illuminate\Support\Arr;
use InvalidArgumentException;

/**
 * Catalogue of the content sections a CMS page can be composed of.
 *
 * Each section type declares its fields once; validation, sanitizing, media
 * usage tracking, and the admin form are all derived from that declaration.
 */
class SectionRegistry
{
    /** @var array<string, array{label: string, description: string, fields: array<int, Field>}>|null */
    private ?array $definitions = null;

    /**
     * @return array<string, array{label: string, description: string, fields: array<int, Field>}>
     */
    public function all(): array
    {
        return $this->definitions ??= $this->define();
    }

    public function has(string $type): bool
    {
        return array_key_exists($type, $this->all());
    }

    /**
     * @return array<int, Field>
     */
    public function fields(string $type): array
    {
        if (! $this->has($type)) {
            throw new InvalidArgumentException("Unknown section type [{$type}].");
        }

        return $this->all()[$type]['fields'];
    }

    /**
     * Validation rules for a section's data, keyed under the given prefix.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(string $type, string $prefix): array
    {
        return collect($this->fields($type))
            ->flatMap(fn (Field $field): array => $field->rules($prefix))
            ->all();
    }

    /**
     * Readable attribute names for a section's validation messages.
     *
     * @return array<string, string>
     */
    public function attributes(string $type, string $prefix): array
    {
        return collect($this->fields($type))
            ->flatMap(fn (Field $field): array => $field->attributes($prefix))
            ->all();
    }

    /**
     * Keep only declared fields, cast to their declared types.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function sanitize(string $type, array $data): array
    {
        return collect($this->fields($type))
            ->mapWithKeys(fn (Field $field): array => [$field->name => $field->sanitize($data[$field->name] ?? null)])
            ->all();
    }

    /**
     * Default data for a freshly added section.
     *
     * @return array<string, mixed>
     */
    public function defaults(string $type): array
    {
        return collect($this->fields($type))
            ->mapWithKeys(fn (Field $field): array => [$field->name => $field->default ?? $field->sanitize(null)])
            ->all();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<int, int>
     */
    public function mediaIds(string $type, array $data): array
    {
        if (! $this->has($type)) {
            return [];
        }

        return array_values(array_unique(Arr::flatten(array_map(
            fn (Field $field): array => $field->mediaIds($data[$field->name] ?? null),
            $this->fields($type),
        ))));
    }

    /**
     * Serializable catalogue for the admin section builder.
     *
     * @return array<int, array{type: string, label: string, description: string, fields: array<int, Field>, defaults: array<string, mixed>}>
     */
    public function catalogue(): array
    {
        return collect($this->all())
            ->map(fn (array $definition, string $type): array => [
                'type' => $type,
                'label' => $definition['label'],
                'description' => $definition['description'],
                'fields' => $definition['fields'],
                'defaults' => $this->defaults($type),
            ])
            ->values()
            ->all();
    }

    /**
     * @return array<string, array{label: string, description: string, fields: array<int, Field>}>
     */
    private function define(): array
    {
        $eyebrow = fn (): Field => Field::text('eyebrow', 'Eyebrow')->max(80)->help('Small label shown above the heading.');
        $heading = fn (bool $required = false): Field => Field::text('heading', 'Heading')->max(160)->required($required);
        $subheading = fn (): Field => Field::textarea('subheading', 'Subheading')->max(400);
        $limit = fn (int $default = 6, int $max = 12): Field => Field::number('limit', 'Number of items')->between(1, $max)->default($default);
        $ctaLabel = fn (string $prefix = 'cta'): Field => Field::text($prefix.'_label', 'Button label')->max(60);
        $ctaUrl = fn (string $prefix = 'cta'): Field => Field::url($prefix.'_url', 'Button link')->placeholder('/properties');

        return [
            'hero' => [
                'label' => 'Hero',
                'description' => 'Full-width opening banner with image or video background.',
                'fields' => [
                    $eyebrow(),
                    $heading(true),
                    Field::textarea('subheading', 'Subheading')->max(400),
                    Field::image('background_image', 'Background image')->help('Use a landscape photo at least 2400px wide. This image is loaded with high priority.'),
                    Field::video('background_video', 'Background video')->help('Optional muted loop (MP4/WebM, ideally under 8 MB). The image is used as the poster.'),
                    Field::number('overlay', 'Overlay darkness (%)')->between(0, 85)->default(40),
                    Field::select('height', 'Height', ['full' => 'Full screen', 'large' => 'Large', 'medium' => 'Medium'])->default('full'),
                    Field::text('primary_cta_label', 'Primary button label')->max(60),
                    Field::url('primary_cta_url', 'Primary button link'),
                    Field::text('secondary_cta_label', 'Secondary button label')->max(60),
                    Field::url('secondary_cta_url', 'Secondary button link'),
                    Field::boolean('show_search', 'Show property search')->default(true),
                ],
            ],
            'property_search' => [
                'label' => 'Property search',
                'description' => 'Standalone search bar for sale and rental listings.',
                'fields' => [$eyebrow(), $heading(), $subheading()],
            ],
            'properties' => [
                'label' => 'Property showcase',
                'description' => 'Grid of featured, latest, sale or rental properties.',
                'fields' => [
                    $eyebrow(), $heading(), $subheading(),
                    Field::select('source', 'Which properties', [
                        'featured' => 'Featured properties',
                        'latest' => 'Latest properties',
                        'sale' => 'Latest for sale',
                        'rent' => 'Latest for rent',
                    ])->default('featured')->required(),
                    Field::select('property_type_id', 'Limit to property type')->source('property_types'),
                    $limit(6),
                    $ctaLabel(), $ctaUrl(),
                ],
            ],
            'stats' => [
                'label' => 'Statistics',
                'description' => 'Key figures about your business.',
                'fields' => [
                    $eyebrow(), $heading(),
                    Field::repeater('items', 'Figures', [
                        Field::text('value', 'Value')->max(20)->required(),
                        Field::text('label', 'Label')->max(80)->required(),
                    ])->maxItems(6)->help('Only publish figures you can verify. Visitors and search engines rely on their accuracy.'),
                ],
            ],
            'image_text' => [
                'label' => 'Image & text',
                'description' => 'Story block pairing a photograph with formatted text (e.g. About us).',
                'fields' => [
                    $eyebrow(), $heading(true),
                    Field::markdown('body', 'Body'),
                    Field::image('image', 'Image'),
                    Field::select('image_position', 'Image position', ['left' => 'Left', 'right' => 'Right'])->default('right'),
                    $ctaLabel(), $ctaUrl(),
                ],
            ],
            'features' => [
                'label' => 'Highlights',
                'description' => 'Numbered pillars such as reasons to choose you.',
                'fields' => [
                    $eyebrow(), $heading(), $subheading(),
                    Field::repeater('items', 'Highlights', [
                        Field::text('title', 'Title')->max(120)->required(),
                        Field::textarea('description', 'Description')->max(500),
                    ])->maxItems(8),
                ],
            ],
            'services' => [
                'label' => 'Services',
                'description' => 'Your published services.',
                'fields' => [$eyebrow(), $heading(), $subheading(), $limit(6), $ctaLabel(), $ctaUrl()],
            ],
            'projects' => [
                'label' => 'Projects',
                'description' => 'Developments and projects showcase.',
                'fields' => [
                    $eyebrow(), $heading(), $subheading(), $limit(3),
                    Field::boolean('featured_only', 'Featured projects only')->default(true),
                    $ctaLabel(), $ctaUrl(),
                ],
            ],
            'locations' => [
                'label' => 'Locations',
                'description' => 'Featured cities and neighbourhoods with listing counts.',
                'fields' => [$eyebrow(), $heading(), $subheading(), $limit(6)],
            ],
            'testimonials' => [
                'label' => 'Testimonials',
                'description' => 'Published client testimonials.',
                'fields' => [$eyebrow(), $heading(), $limit(6)],
            ],
            'gallery' => [
                'label' => 'Gallery',
                'description' => 'Images from one of your galleries.',
                'fields' => [$eyebrow(), $heading(), $subheading(), Field::select('gallery_id', 'Gallery')->source('galleries')->required()],
            ],
            'videos' => [
                'label' => 'Videos',
                'description' => 'Published videos.',
                'fields' => [$eyebrow(), $heading(), $subheading(), $limit(3, 9)],
            ],
            'banner' => [
                'label' => 'Promotional banner',
                'description' => 'Highlighted message with an image and a button.',
                'fields' => [
                    $eyebrow(), $heading(true),
                    Field::textarea('body', 'Text')->max(600),
                    Field::image('image', 'Image'),
                    Field::select('tone', 'Style', ['dark' => 'Dark', 'light' => 'Light', 'accent' => 'Accent'])->default('dark'),
                    $ctaLabel(), $ctaUrl(),
                ],
            ],
            'cta' => [
                'label' => 'Call to action',
                'description' => 'Closing invitation to get in touch.',
                'fields' => [
                    $heading(true),
                    Field::textarea('body', 'Text')->max(600),
                    Field::image('background_image', 'Background image'),
                    Field::text('primary_cta_label', 'Primary button label')->max(60),
                    Field::url('primary_cta_url', 'Primary button link'),
                    Field::text('secondary_cta_label', 'Secondary button label')->max(60),
                    Field::url('secondary_cta_url', 'Secondary button link'),
                ],
            ],
            'rich_text' => [
                'label' => 'Text',
                'description' => 'Formatted long-form text (policies, terms, articles).',
                'fields' => [
                    $heading(),
                    Field::markdown('body', 'Body')->required(),
                    Field::select('width', 'Width', ['narrow' => 'Narrow (reading)', 'wide' => 'Wide'])->default('narrow'),
                ],
            ],
            'faq' => [
                'label' => 'FAQ',
                'description' => 'Questions and answers from the FAQ module.',
                'fields' => [
                    $eyebrow(), $heading(),
                    Field::text('category', 'Only this category')->max(100),
                    $limit(10, 50),
                ],
            ],
            'team' => [
                'label' => 'Team',
                'description' => 'Published team members.',
                'fields' => [$eyebrow(), $heading(), $subheading()],
            ],
            'blog' => [
                'label' => 'Latest articles',
                'description' => 'Most recent blog posts.',
                'fields' => [$eyebrow(), $heading(), $limit(3, 9), $ctaLabel(), $ctaUrl()],
            ],
            'contact' => [
                'label' => 'Contact',
                'description' => 'Contact details, enquiry form and map.',
                'fields' => [
                    $eyebrow(), $heading(),
                    Field::textarea('body', 'Introduction')->max(600),
                    Field::boolean('show_form', 'Show enquiry form')->default(true),
                    Field::boolean('show_details', 'Show contact details')->default(true),
                    Field::boolean('show_map', 'Show map (set the map URL in Settings → Contact)')->default(true),
                ],
            ],
        ];
    }
}
