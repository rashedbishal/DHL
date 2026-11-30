<?php

namespace App\Http\Controllers\Admin;

use App\Cms\Field;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Response;

/**
 * Administrator account management — Mother Admin only.
 *
 * Every action is authorized against UserPolicy in addition to the
 * `can:manage-admins` route middleware.
 *
 * @extends ResourceController<User>
 */
class AdminUserController extends ResourceController
{
    protected function model(): string
    {
        return User::class;
    }

    protected function routePrefix(): string
    {
        return 'admin.admins';
    }

    protected function labels(): array
    {
        return ['title' => 'Administrators', 'singular' => 'Administrator', 'description' => 'All administrators can manage website content. Only you, the Mother Admin, can manage administrator accounts.'];
    }

    protected function formGroups(?Model $model): array
    {
        return [[
            'title' => 'Account',
            'fields' => [
                Field::text('name', 'Name')->required()->max(255),
                Field::email('email', 'Email')->required()->withRules([Rule::unique('users', 'email')->ignore($model?->getKey())]),
                Field::password('password', $model ? 'New password (leave blank to keep the current one)' : 'Password')
                    ->required($model === null)
                    ->withRules(['confirmed', Password::defaults()]),
                Field::password('password_confirmation', 'Confirm password'),
            ],
        ]];
    }

    protected function valueFor(Model $model, Field $field): mixed
    {
        return in_array($field->name, ['password', 'password_confirmation'], true) ? '' : parent::valueFor($model, $field);
    }

    protected function persist(Model $model, array $values): void
    {
        $passwordChanged = ($values['password'] ?? '') !== '';

        $model->name = $values['name'];
        $model->email = Str::lower($values['email']);

        if ($passwordChanged) {
            $model->password = $values['password'];
            $model->remember_token = Str::random(60);
        }

        if (! $model->exists) {
            $model->forceFill(['email_verified_at' => now()]);
        }

        $model->save();

        if ($passwordChanged && config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))->where('user_id', $model->id)->delete();
        }
    }

    protected function columns(): array
    {
        return [
            ['key' => 'name', 'label' => 'Name'],
            ['key' => 'email', 'label' => 'Email', 'type' => 'muted'],
            ['key' => 'role', 'label' => 'Role', 'type' => 'badge'],
            ['key' => 'created', 'label' => 'Added', 'type' => 'muted'],
        ];
    }

    protected function row(Model $model): array
    {
        return [
            'name' => $model->name,
            'email' => $model->email,
            'role' => $model->is_mother_admin ? 'Mother Admin' : 'Admin',
            'created' => $model->created_at?->format('j M Y'),
            'can_edit' => Gate::allows('update', $model),
        ];
    }

    protected function searchable(): array
    {
        return ['name', 'email'];
    }

    protected function indexQuery(Builder $query): void
    {
        $query->orderByDesc('is_mother_admin')->orderBy('name');
    }

    protected function viewUrl(Model $model): ?string
    {
        return null;
    }

    protected function canDelete(Model $model): bool
    {
        return Gate::allows('delete', $model);
    }

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', User::class);

        return parent::index($request);
    }

    public function create(): Response
    {
        Gate::authorize('create', User::class);

        return parent::create();
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', User::class);

        return parent::store($request);
    }

    public function edit(string $id): Response
    {
        Gate::authorize('update', $this->findModel($id));

        return parent::edit($id);
    }

    public function update(Request $request, string $id): RedirectResponse
    {
        Gate::authorize('update', $this->findModel($id));

        return parent::update($request, $id);
    }

    public function destroy(string $id): RedirectResponse
    {
        Gate::authorize('delete', $this->findModel($id));

        return parent::destroy($id);
    }
}
