<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Support\Settings\SettingsRegistry;
use App\Support\Settings\SettingsRepository;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    public function __construct(private SettingsRepository $settings) {}

    public function edit(string $group = 'general'): Response
    {
        $groups = SettingsRegistry::groups();
        abort_unless(isset($groups[$group]), 404);

        $fields = $groups[$group]['fields'];
        $values = collect($fields)->mapWithKeys(fn (Field $field): array => [$field->name => $this->settings->get($field->name)])->all();
        $mediaIds = collect($fields)->flatMap(fn (Field $field): array => $field->mediaIds($values[$field->name] ?? null));

        return Inertia::render('admin/settings', [
            'groups' => collect($groups)->map(fn (array $definition, string $key): array => [
                'key' => $key,
                'label' => $definition['label'],
            ])->values()->all(),
            'group' => ['key' => $group, ...$groups[$group]],
            'values' => $values,
            'media' => Media::query()->whereIn('id', $mediaIds->filter())->get()
                ->mapWithKeys(fn (Media $media): array => [$media->id => $media->toPayload()]),
        ]);
    }

    public function update(Request $request, string $group): RedirectResponse
    {
        $groups = SettingsRegistry::groups();
        abort_unless(isset($groups[$group]), 404);

        $fields = $groups[$group]['fields'];
        $validated = $request->validate(
            collect($fields)->flatMap(fn (Field $field): array => $field->rules(''))->all(),
            [],
            collect($fields)->flatMap(fn (Field $field): array => $field->attributes(''))->all(),
        );

        $this->settings->save(collect($fields)
            ->mapWithKeys(fn (Field $field): array => [$field->name => $validated[$field->name] ?? null])
            ->all());

        Inertia::flash('toast', ['type' => 'success', 'message' => $groups[$group]['label'].' settings saved.']);

        return back();
    }
}
