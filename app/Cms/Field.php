<?php

namespace App\Cms;

use App\Enums\MediaType;
use App\Rules\SafeUrl;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;
use JsonSerializable;

/**
 * Declarative content field used by page sections, site settings and admin forms.
 * A single definition produces validation rules, sanitized values, media references,
 * and the JSON schema the React admin uses to render the matching input.
 */
class Field implements JsonSerializable
{
    public bool $required = false;

    public ?int $max = null;

    public int|float|null $minValue = null;

    public int|float|null $maxValue = null;

    public mixed $default = null;

    public ?string $help = null;

    public ?string $placeholder = null;

    /** @var array<int, array{value: string|int, label: string}> */
    public array $options = [];

    /** @var string|null Name of a dynamic option source resolved by the admin controller. */
    public ?string $source = null;

    /** @var array<int, Field> */
    public array $fields = [];

    public ?int $maxItems = null;

    public bool $absoluteOnly = false;

    /** @var array<int, mixed> */
    public array $extraRules = [];

    final public function __construct(public string $type, public string $name, public string $label) {}

    public static function text(string $name, string $label): static
    {
        return (new static('text', $name, $label))->max(255);
    }

    public static function email(string $name, string $label): static
    {
        return (new static('email', $name, $label))->max(255);
    }

    public static function textarea(string $name, string $label): static
    {
        return (new static('textarea', $name, $label))->max(2000);
    }

    public static function markdown(string $name, string $label): static
    {
        return (new static('markdown', $name, $label))->max(50000);
    }

    public static function url(string $name, string $label): static
    {
        return (new static('url', $name, $label))->max(2048);
    }

    public static function number(string $name, string $label): static
    {
        return new static('number', $name, $label);
    }

    public static function boolean(string $name, string $label): static
    {
        return (new static('boolean', $name, $label))->default(false);
    }

    public static function date(string $name, string $label): static
    {
        return new static('date', $name, $label);
    }

    public static function datetime(string $name, string $label): static
    {
        return new static('datetime', $name, $label);
    }

    public static function password(string $name, string $label): static
    {
        return (new static('password', $name, $label))->max(255);
    }

    /**
     * @param  array<string|int, string>  $options  value => label
     */
    public static function checkboxes(string $name, string $label, array $options = []): static
    {
        $field = new static('checkboxes', $name, $label);
        $field->options = collect($options)->map(fn (string $text, string|int $value): array => ['value' => $value, 'label' => $text])->values()->all();

        return $field;
    }

    public static function color(string $name, string $label): static
    {
        return new static('color', $name, $label);
    }

    /**
     * @param  array<string|int, string>  $options  value => label
     */
    public static function select(string $name, string $label, array $options = []): static
    {
        $field = new static('select', $name, $label);
        $field->options = collect($options)->map(fn (string $text, string|int $value): array => ['value' => $value, 'label' => $text])->values()->all();

        return $field;
    }

    public static function image(string $name, string $label): static
    {
        return new static('image', $name, $label);
    }

    public static function images(string $name, string $label): static
    {
        return (new static('images', $name, $label))->maxItems(60);
    }

    public static function video(string $name, string $label): static
    {
        return new static('video', $name, $label);
    }

    public static function document(string $name, string $label): static
    {
        return new static('document', $name, $label);
    }

    /**
     * @param  array<int, Field>  $fields
     */
    public static function repeater(string $name, string $label, array $fields): static
    {
        $field = (new static('repeater', $name, $label))->maxItems(12);
        $field->fields = $fields;

        return $field;
    }

    public function required(bool $required = true): static
    {
        $this->required = $required;

        return $this;
    }

    public function max(int $max): static
    {
        $this->max = $max;

        return $this;
    }

    public function between(int|float $min, int|float $max): static
    {
        $this->minValue = $min;
        $this->maxValue = $max;

        return $this;
    }

    public function default(mixed $value): static
    {
        $this->default = $value;

        return $this;
    }

    public function help(string $help): static
    {
        $this->help = $help;

        return $this;
    }

    public function placeholder(string $placeholder): static
    {
        $this->placeholder = $placeholder;

        return $this;
    }

    public function source(string $source): static
    {
        $this->source = $source;

        return $this;
    }

    /**
     * Only accept absolute http(s) URLs.
     */
    public function absolute(): static
    {
        $this->absoluteOnly = true;

        return $this;
    }

    /**
     * Additional validation rules appended to the generated ones.
     *
     * @param  array<int, mixed>  $rules
     */
    public function withRules(array $rules): static
    {
        $this->extraRules = [...$this->extraRules, ...$rules];

        return $this;
    }

    public function maxItems(int $maxItems): static
    {
        $this->maxItems = $maxItems;

        return $this;
    }

    /**
     * Validation rules keyed by attribute path.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(string $prefix): array
    {
        $path = $prefix === '' ? $this->name : $prefix.'.'.$this->name;
        $base = [$this->required ? 'required' : 'nullable'];

        $rules = match ($this->type) {
            'text', 'textarea', 'markdown', 'password' => [$path => [...$base, 'string', 'max:'.$this->max]],
            'email' => [$path => [...$base, 'string', 'email', 'max:'.$this->max]],
            'url' => [$path => [...$base, 'string', 'max:'.$this->max, new SafeUrl(! $this->absoluteOnly)]],
            'date', 'datetime' => [$path => [...$base, 'date']],
            'checkboxes' => [
                $path => ['nullable', 'array'],
                $path.'.*' => [$this->source !== null
                    ? Rule::exists(OptionSources::table($this->source), 'id')
                    : Rule::in(array_column($this->options, 'value'))],
            ],
            'number' => [$path => array_values(array_filter([...$base, 'numeric',
                $this->minValue !== null ? 'min:'.$this->minValue : null,
                $this->maxValue !== null ? 'max:'.$this->maxValue : null,
            ]))],
            'boolean' => [$path => ['nullable', 'boolean']],
            'color' => [$path => [...$base, 'string', 'regex:/^#[0-9a-fA-F]{6}$/']],
            'select' => [$path => [...$base, $this->source !== null
                ? Rule::exists(OptionSources::table($this->source), 'id')
                : Rule::in(array_column($this->options, 'value'))]],
            'image', 'video', 'document' => [$path => [...$base, 'integer', $this->mediaExistsRule()]],
            'images' => [
                $path => [...$base, 'array', 'max:'.($this->maxItems ?? 60)],
                $path.'.*' => ['integer', $this->mediaExistsRule()],
            ],
            'repeater' => $this->repeaterRules($path, $base),
            default => [$path => ['prohibited']],
        };

        if ($this->extraRules !== [] && isset($rules[$path])) {
            $rules[$path] = [...$rules[$path], ...$this->extraRules];
        }

        return $rules;
    }

    /**
     * Human-readable attribute names for validation messages, keyed by attribute path.
     *
     * @return array<string, string>
     */
    public function attributes(string $prefix): array
    {
        $path = $prefix === '' ? $this->name : $prefix.'.'.$this->name;
        // "Property type" → "property type", but acronyms such as "URL slug" are kept.
        $label = preg_match('/^\p{Lu}{2}/u', $this->label) ? $this->label : Str::lcfirst($this->label);
        $attributes = [$path => $label];

        if (in_array($this->type, ['images', 'checkboxes'], true)) {
            $attributes[$path.'.*'] = $label;
        }

        foreach ($this->fields as $field) {
            $attributes = [...$attributes, ...$field->attributes($path.'.*')];
        }

        return $attributes;
    }

    /**
     * Normalise a submitted value to the field's type, dropping unknown keys.
     */
    public function sanitize(mixed $value): mixed
    {
        if ($value === null || $value === '') {
            return match ($this->type) {
                'number' => $this->default,
                'boolean' => false,
                'images', 'repeater', 'checkboxes' => [],
                default => null,
            };
        }

        return match ($this->type) {
            'number' => is_numeric($value) ? $value + 0 : null,
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
            'image', 'video', 'document' => (int) $value,
            'images' => array_values(array_map('intval', (array) $value)),
            'checkboxes' => array_values(array_map(fn (mixed $item): int|string => $this->source !== null ? (int) $item : $item, (array) $value)),
            'password' => (string) $value,
            'select' => $this->source !== null ? (int) $value : $value,
            'repeater' => array_values(array_map(
                fn (mixed $row): array => collect($this->fields)
                    ->mapWithKeys(fn (Field $field): array => [$field->name => $field->sanitize(is_array($row) ? ($row[$field->name] ?? null) : null)])
                    ->all(),
                (array) $value,
            )),
            default => is_scalar($value) ? trim((string) $value) : null,
        };
    }

    /**
     * Media ids referenced by a (sanitized) value of this field.
     *
     * @return array<int, int>
     */
    public function mediaIds(mixed $value): array
    {
        return match ($this->type) {
            'image', 'video', 'document' => $value ? [(int) $value] : [],
            'images' => array_map('intval', (array) $value),
            'repeater' => collect((array) $value)
                ->flatMap(fn (mixed $row): array => collect($this->fields)
                    ->flatMap(fn (Field $field): array => $field->mediaIds(is_array($row) ? ($row[$field->name] ?? null) : null))
                    ->all())
                ->values()
                ->all(),
            default => [],
        };
    }

    public function isMedia(): bool
    {
        return in_array($this->type, ['image', 'images', 'video', 'document'], true);
    }

    /**
     * @return array<string, mixed>
     */
    public function jsonSerialize(): array
    {
        return array_filter([
            'type' => $this->type,
            'name' => $this->name,
            'label' => $this->label,
            'required' => $this->required,
            'max' => $this->max,
            'min_value' => $this->minValue,
            'max_value' => $this->maxValue,
            'default' => $this->default,
            'help' => $this->help,
            'placeholder' => $this->placeholder,
            'options' => $this->options,
            'source' => $this->source,
            'fields' => $this->fields,
            'max_items' => $this->maxItems,
            'absolute' => $this->absoluteOnly ?: null,
        ], fn (mixed $value): bool => $value !== null && $value !== []);
    }

    private function mediaExistsRule(): Exists
    {
        $type = match ($this->type) {
            'video' => MediaType::Video,
            'document' => MediaType::Document,
            default => MediaType::Image,
        };

        return Rule::exists('media', 'id')->where('type', $type->value);
    }

    /**
     * @param  array<int, string>  $base
     * @return array<string, array<int, mixed>>
     */
    private function repeaterRules(string $path, array $base): array
    {
        $rules = [$path => [...$base, 'array', 'max:'.($this->maxItems ?? 12)]];

        foreach ($this->fields as $field) {
            $rules = [...$rules, ...$field->rules($path.'.*')];
        }

        return $rules;
    }
}
