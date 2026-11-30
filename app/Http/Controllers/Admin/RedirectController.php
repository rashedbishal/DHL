<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\Redirect;
use App\Rules\SafeUrl;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

/**
 * @extends ResourceController<Redirect>
 */
class RedirectController extends ResourceController
{
    protected function model(): string
    {
        return Redirect::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.redirects';
    }

    protected function labels(): array
    {
        return ['title' => 'Redirects', 'singular' => 'Redirect', 'description' => 'Permanent (301) redirects preserve search rankings when URLs change. Slug changes add redirects automatically.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Redirect',
            'fields' => [
                Field::text('from_path', 'From path')->required()->max(255)->placeholder('/old-page')
                    ->withRules(['regex:/^\/[^\s?#]*$/', 'not_in:/', Rule::unique('redirects', 'from_path')->ignore($model?->getKey())]),
                Field::text('to_path', 'To path or URL')->required()->max(2048)->placeholder('/new-page')->withRules([new SafeUrl]),
                Field::select('status_code', 'Type', ['301' => '301 Permanent', '302' => '302 Temporary'])->required()->default('301'),
            ],
        ]];
    }

    protected function valueFor(Model $model, Field $field): mixed
    {
        return $field->name === 'status_code' ? (string) $model->status_code : parent::valueFor($model, $field);
    }

    protected function columns(): array
    {
        return [
            ['key' => 'from_path', 'label' => 'From'],
            ['key' => 'to_path', 'label' => 'To', 'type' => 'muted'],
            ['key' => 'status_code', 'label' => 'Type', 'type' => 'badge'],
            ['key' => 'hits', 'label' => 'Hits', 'type' => 'number'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['from_path' => $model->from_path, 'to_path' => $model->to_path, 'status_code' => (string) $model->status_code, 'hits' => $model->hits];
    }

    protected function searchable(): array
    {
        return ['from_path', 'to_path'];
    }

    protected function viewUrl(Model $model): ?string
    {
        return null;
    }
}
