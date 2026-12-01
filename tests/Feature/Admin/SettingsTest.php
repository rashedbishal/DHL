<?php

use App\Models\Media;
use App\Models\MediaUsage;
use App\Models\User;
use App\Support\Settings\SettingsRepository;

beforeEach(function () {
    $this->admin = User::factory()->create();
});

test('settings are saved and shared with the public site', function () {
    $logo = Media::factory()->create();

    $this->actingAs($this->admin)
        ->put(route('admin.settings.update', 'general'), ['site_name' => 'Harbour Estates', 'logo' => $logo->id, 'copyright_text' => '© {year} Harbour'])
        ->assertRedirect();

    $this->get('/')->assertInertia(fn ($page) => $page
        ->where('site.name', 'Harbour Estates')
        ->where('site.logo.id', $logo->id)
        ->where('site.footer.copyright', '© '.now()->year.' Harbour'));

    expect(MediaUsage::query()->where('usable_type', 'setting')->value('media_id'))->toBe($logo->id);
});

test('theme colours must be hex values', function () {
    $this->actingAs($this->admin)
        ->put(route('admin.settings.update', 'theme'), ['color_primary' => 'red;}</style><script>', 'color_accent' => '#aa7744', 'color_surface' => '#ffffff'])
        ->assertSessionHasErrors('color_primary');
});

test('chat widgets build safe links from settings', function () {
    $this->actingAs($this->admin)->put(route('admin.settings.update', 'widgets'), [
        'whatsapp_enabled' => true,
        'whatsapp_number' => '+880 1700-000000',
        'whatsapp_message' => 'Hello there',
        'messenger_enabled' => false,
        'widget_position' => 'left',
    ])->assertRedirect();

    $this->get('/')->assertInertia(fn ($page) => $page
        ->where('site.widgets.whatsapp.url', 'https://wa.me/8801700000000?text=Hello%20there')
        ->where('site.widgets.messenger', null)
        ->where('site.widgets.position', 'left'));
});

test('unknown settings groups return 404', function () {
    $this->actingAs($this->admin)->get(route('admin.settings.edit', 'secrets'))->assertNotFound();
});

test('the settings screen shows a group with its saved values', function () {
    app(SettingsRepository::class)->save(['contact_email' => 'hello@example.com']);

    $this->actingAs($this->admin)
        ->get(route('admin.settings.edit', 'contact'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/settings')
            ->where('group.key', 'contact')
            ->where('group.label', 'Contact')
            ->where('values.contact_email', 'hello@example.com')
            ->where('groups', fn ($groups) => collect($groups)->pluck('key')->all() === ['general', 'contact', 'header', 'footer', 'theme', 'listings', 'seo', 'widgets']));

    $this->actingAs($this->admin)
        ->get(route('admin.settings.edit'))
        ->assertInertia(fn ($page) => $page->where('group.key', 'general'));
});
