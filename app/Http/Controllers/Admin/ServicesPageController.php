<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Config\PageContent;
use App\Services\FieldLimits;
use App\Support\Field;
use App\Support\ServiceIcons;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** The Services page: headings plus three lists an admin can grow and reorder. */
class ServicesPageController extends Controller
{
    use SavesContent;

    public const KEY = 'services_page';

    private const HEADINGS = ['headline', 'additional_heading', 'process_heading', 'cta_heading'];

    private const TEXTS = ['intro', 'additional_intro', 'process_intro', 'cta_text'];

    private const LISTS = ['main_services', 'additional_services', 'process'];

    public function edit(): Response
    {
        $content = PageContent::get(self::KEY);

        $heading = fn (string $name, string $label, bool $required = false): array => Field::make('text', $name, $label, 'services.heading', $required);
        $text = fn (string $name, string $label): array => Field::make('textarea', $name, $label, 'services.text');
        $icon = Field::select('icon', 'Icon', ServiceIcons::OPTIONS);
        $title = Field::make('text', 'title', 'Title', 'services.title', true);
        $description = Field::make('textarea', 'description', 'Description', 'services.text', true);
        $list = fn (string $name, string $label, array $fields): array => Field::make('repeater', $name, $label, fields: $fields, max_items: 30);

        $values = [];

        foreach ([...self::HEADINGS, ...self::TEXTS] as $key) {
            $values[$key] = (string) ($content[$key] ?? '');
        }

        foreach (self::LISTS as $key) {
            $values[$key] = $content[$key] ?? [];
        }

        return $this->editor(
            ['title' => 'Services page', 'singular' => 'Services page', 'index' => null],
            ['id' => self::KEY, 'title' => 'Services page'],
            [
                ['title' => 'Banner', 'fields' => [$heading('headline', 'Headline', true), $text('intro', 'Introduction')]],
                ['title' => 'Main services', 'fields' => [$list('main_services', 'Main service', [
                    $icon, $title, $description,
                    Field::make('textarea', 'features', 'Bullet points, one per line', 'services.list'),
                ])]],
                ['title' => 'Additional services', 'fields' => [
                    $heading('additional_heading', 'Heading'), $text('additional_intro', 'Introduction'),
                    $list('additional_services', 'Service', [$icon, $title, $description]),
                ]],
                ['title' => 'Process', 'description' => 'Steps are numbered in the order shown.', 'fields' => [
                    $heading('process_heading', 'Heading'), $text('process_intro', 'Introduction'),
                    $list('process', 'Step', [$title, $description]),
                ]],
                ['title' => 'Call to action', 'fields' => [$heading('cta_heading', 'Heading'), $text('cta_text', 'Text')]],
            ],
            $values,
            route('admin.services-page.update', absolute: false),
        );
    }

    public function update(Request $request): RedirectResponse
    {
        $rules = [];

        foreach (self::HEADINGS as $key) {
            $rules[$key] = [$key === 'headline' ? 'required' : 'nullable', 'string', FieldLimits::max('services.heading')];
        }

        foreach (self::TEXTS as $key) {
            $rules[$key] = ['nullable', 'string', FieldLimits::max('services.text')];
        }

        foreach (self::LISTS as $key) {
            $rules[$key] = ['array', 'max:30'];
            $rules["{$key}.*.title"] = ['required', 'string', FieldLimits::max('services.title')];
            $rules["{$key}.*.description"] = ['required', 'string', FieldLimits::max('services.text')];
        }

        foreach (['main_services', 'additional_services'] as $key) {
            $rules["{$key}.*.icon"] = ['nullable', Rule::in(array_keys(ServiceIcons::OPTIONS))];
        }

        $rules['main_services.*.features'] = ['nullable', 'string', FieldLimits::max('services.list')];

        $validated = $request->validate($rules);

        // An emptied list is not sent by the form at all.
        foreach (self::LISTS as $key) {
            $validated[$key] = array_values($validated[$key] ?? []);
        }

        $this->attempt(fn () => PageContent::updateOrCreate(['key' => self::KEY], ['content' => $validated]), 'Saved.');

        return back();
    }
}
