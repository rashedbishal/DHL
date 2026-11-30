<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\TeamMember;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @extends ResourceController<TeamMember>
 */
class TeamMemberController extends ResourceController
{
    protected function model(): string
    {
        return TeamMember::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.team-members';
    }

    protected function labels(): array
    {
        return ['title' => 'Team', 'singular' => 'Team member'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Team member',
            'fields' => [
                Field::text('name', 'Name')->required()->max(120),
                Field::text('position', 'Position')->required()->max(120),
                Field::textarea('bio', 'Short bio')->max(1500),
                Field::image('photo_id', 'Photo'),
                Field::email('email', 'Email'),
                Field::text('phone', 'Phone')->max(40),
                Field::url('linkedin_url', 'LinkedIn profile')->absolute(),
                Field::boolean('is_published', 'Published')->default(true),
                Field::number('sort_order', 'Sort order')->between(0, 9999)->default(0),
            ],
        ]];
    }

    protected function columns(): array
    {
        return [
            ['key' => 'photo', 'label' => '', 'type' => 'image'],
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'position', 'label' => 'Position', 'type' => 'muted'],
            ['key' => 'is_published', 'label' => 'Published', 'type' => 'boolean'],
        ];
    }

    protected function row(Model $model): array
    {
        return ['photo' => $model->photo?->toPayload(), 'name' => $model->name, 'position' => $model->position, 'is_published' => $model->is_published];
    }

    protected function searchable(): array
    {
        return ['name', 'position'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->with('photo')->orderBy('sort_order')->orderBy('id');
    }
}
