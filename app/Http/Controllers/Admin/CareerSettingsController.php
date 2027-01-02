<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Admin\Concerns\SavesContent;
use App\Http\Controllers\Controller;
use App\Models\Career\CareerSetting;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use App\Support\Field;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class CareerSettingsController extends Controller
{
    use SavesContent;

    private const TEXT = ['heading', 'subtitle', 'no_openings_message', 'default_email'];

    public function edit(): Response
    {
        $settings = CareerSetting::current();
        $values = ['hero_image' => null, 'remove_hero_image' => false];

        foreach (self::TEXT as $key) {
            $values[$key] = (string) $settings->getAttribute($key);
        }

        return $this->editor(
            ['title' => 'Career page', 'singular' => 'Career page', 'index' => null],
            ['id' => $settings->id, 'title' => 'Career page'],
            [['title' => 'Career page', 'fields' => [
                Field::make('text', 'heading', 'Heading', 'career.heading', true),
                Field::make('textarea', 'subtitle', 'Sub-line', 'career.subtitle'),
                Field::make('textarea', 'no_openings_message', 'Message when there are no openings', 'career.no_openings'),
                Field::make('email', 'default_email', 'Send applications for unlisted positions to', 'career.email'),
                Field::image('hero_image', 'Banner image', 'careerHero', ImageOptimizer::UPLOAD_KB, $settings->getAttribute('hero_image')),
                ...($settings->getRawOriginal('hero_image') ? [Field::make('boolean', 'remove_hero_image', 'Remove the banner image')] : []),
            ]]],
            $values,
            route('admin.career-settings.update', absolute: false),
        );
    }

    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'heading' => ['required', 'string', FieldLimits::max('career.heading')],
            'subtitle' => ['nullable', 'string', FieldLimits::max('career.subtitle')],
            'no_openings_message' => ['nullable', 'string', FieldLimits::max('career.no_openings')],
            'default_email' => ['nullable', 'email', FieldLimits::max('career.email')],
            'hero_image' => ImageOptimizer::rules(),
            'remove_hero_image' => ['nullable', 'boolean'],
        ]);

        $settings = CareerSetting::current();

        $this->attempt(function () use ($request, $settings): void {
            $settings->fill($request->only(self::TEXT));
            $previous = $settings->getRawOriginal('hero_image');

            if ($file = $request->file('hero_image')) {
                $settings->setAttribute('hero_image', $this->storeImage($file, 'career', 'career-hero'));
            } elseif ($request->boolean('remove_hero_image')) {
                $settings->setAttribute('hero_image', null);
            }

            $settings->save();

            if ($previous && $previous !== $settings->getRawOriginal('hero_image')) {
                $this->deleteFile('career', $previous);
            }
        }, 'Career page saved.');

        return back();
    }
}
