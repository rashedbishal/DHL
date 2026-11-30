<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\SocialLink;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<SocialLink>
 */
class SocialLinkController extends ResourceController
{
    protected function model(): string
    {
        return SocialLink::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.social-links';
    }

    protected function labels(): array
    {
        return ['title' => 'Social links', 'singular' => 'Social link', 'description' => 'Profiles shown in the footer and in structured data (sameAs).'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Social link',
            'fields' => [
                Field::select('platform', 'Platform', SocialLink::PLATFORMS)->required(),
                Field::url('url', 'Profile URL')->absolute()->required(),
                Field::text('label', 'Label')->max(60)->help('Optional accessible label. Defaults to the platform name.'),
                Field::boolean('is_active', 'Active')->default(true),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'platform', 'label' => 'Platform'],
            ['key' => 'url', 'label' => 'URL', 'type' => 'muted'],
            ['key' => 'is_active', 'label' => 'Active', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['platform' => SocialLink::PLATFORMS[$model->platform] ?? $model->platform, 'url' => $model->url, 'is_active' => $model->is_active];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->orderBy('sort_order')->orderBy('id');
    }
}
