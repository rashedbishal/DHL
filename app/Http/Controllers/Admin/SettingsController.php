<?php

namespace App\Http\Controllers\Admin;

use App\Actions\Admin\UpsertAdmin;
use App\Http\Controllers\Controller;
use App\Models\Config\SiteSetting;
use App\Services\FieldLimits;
use App\Services\ImageOptimizer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    private const LOGOS = ['logo', 'logo_inverse'];

    private const SOCIAL = ['facebook_url', 'instagram_url', 'linkedin_url', 'youtube_url', 'x_url'];

    public function edit(Request $request): Response
    {
        $settings = $this->settings();
        $values = [];

        foreach (array_keys($this->rules()) as $key) {
            $values[$key] = (string) $settings->getAttribute($key);
        }

        return Inertia::render('admin/settings', [
            'values' => $values,
            'logos' => collect(self::LOGOS)->mapWithKeys(fn (string $key): array => [
                $key => $settings->getAttribute($key) ? asset('storage/branding/'.$settings->getAttribute($key)) : null,
            ])->all(),
            'email' => $request->user()?->email,
            'limits' => FieldLimits::LIMITS,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $rules = $this->rules();
        $logoRules = [];

        foreach (self::LOGOS as $key) {
            $logoRules[$key.'_file'] = ['nullable', 'file', 'mimes:jpeg,jpg,png,webp', 'max:'.ImageOptimizer::UPLOAD_KB];
            $logoRules[$key.'_remove'] = ['nullable', 'boolean'];
        }

        $validated = $request->validate([...$rules, ...$logoRules]);

        $settings = $this->settings();
        $settings->fill(array_intersect_key($validated, $rules));

        foreach (self::LOGOS as $key) {
            $file = $request->file($key.'_file');
            $previous = $settings->getAttribute($key);

            if ($file instanceof UploadedFile) {
                $name = str_replace('_', '-', $key).'-'.time().'-'.Str::random(8).'.'.ImageOptimizer::extension($file);
                abort_unless(ImageOptimizer::optimizeAndStore($file, 'branding', $name, 'public', 800, 90), 500);
                $settings->setAttribute($key, $name);
            } elseif ($request->boolean($key.'_remove')) {
                $settings->setAttribute($key, null);
            }

            if ($previous && $previous !== $settings->getAttribute($key)) {
                Storage::disk('public')->delete('branding/'.$previous);
            }
        }

        $settings->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Settings saved.']);

        return back();
    }

    public function updateCredentials(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user !== null, 403);

        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);

        $request->validate([
            'current_password' => ['required', 'string', 'current_password'],
            'email' => ['required', 'string', 'email', FieldLimits::max('settings.email'), Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'confirmed', ...array_slice(UpsertAdmin::passwordRules(), 1)],
        ]);

        $user->email = (string) $request->input('email');

        if ($request->filled('password')) {
            $user->password = (string) $request->input('password');
        }

        $user->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Login details updated.']);

        return back();
    }

    private function settings(): SiteSetting
    {
        return SiteSetting::query()->find(1) ?? SiteSetting::forceCreate(['id' => 1]);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function rules(): array
    {
        $phone = ['nullable', 'string', FieldLimits::max('settings.phone')];
        $email = ['nullable', 'email', FieldLimits::max('settings.email')];
        $link = ['nullable', 'url:http,https', FieldLimits::max('settings.social_link')];

        return [
            'header_phone' => $phone,
            'footer_phone' => $phone,
            'footer_email' => $email,
            'enquiry_email' => $email,
            'whatsapp_number' => $phone,
            'messenger_link' => ['nullable', 'string', FieldLimits::max('settings.messenger_link')],
            'trade_license_number' => ['nullable', 'string', FieldLimits::max('settings.trade_license')],
            'office_address' => ['nullable', 'string', FieldLimits::max('settings.office')],
            'office_hours' => ['nullable', 'string', FieldLimits::max('settings.office')],
            'footer_about' => ['nullable', 'string', FieldLimits::max('settings.footer_about')],
            'copyright_text' => ['nullable', 'string', FieldLimits::max('settings.office')],
            ...array_fill_keys(self::SOCIAL, $link),
        ];
    }
}
