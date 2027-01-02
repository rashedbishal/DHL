<?php

use App\Models\Config\SiteSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('site settings, including branding and the enquiry email, are saved', function () {
    $this->get(route('admin.settings.edit'))->assertOk();
    $this->put(route('admin.settings.update'), [
        'header_phone' => '+8801700000000',
        'enquiry_email' => 'sales@example.com',
        'facebook_url' => 'https://facebook.com/dhl',
        'logo_file' => UploadedFile::fake()->image('logo.png', 200, 60),
    ])->assertSessionHasNoErrors();

    $settings = SiteSetting::sole();
    expect($settings->enquiry_email)->toBe('sales@example.com')
        ->and($settings->header_phone)->toBe('+8801700000000');
    Storage::disk('public')->assertExists('branding/'.$settings->logo);

    $this->put(route('admin.settings.update'), ['logo_remove' => true])->assertSessionHasNoErrors();
    expect(SiteSetting::sole()->logo)->toBeNull()
        ->and(Storage::disk('public')->allFiles())->toBe([]);
});

test('invalid emails and links are rejected', function () {
    $this->put(route('admin.settings.update'), ['enquiry_email' => 'nope', 'x_url' => 'javascript:alert(1)'])
        ->assertSessionHasErrors(['enquiry_email', 'x_url']);
});

test('login details need the current password', function () {
    $this->put(route('admin.settings.credentials'), ['current_password' => 'wrong', 'email' => 'new@example.com'])
        ->assertSessionHasErrors('current_password');
});

test('the admin password must be strong', function () {
    $this->put(route('admin.settings.credentials'), [
        'current_password' => 'password',
        'email' => $this->user->email,
        'password' => 'abcd1234',
        'password_confirmation' => 'abcd1234',
    ])->assertSessionHasErrors('password');
});

test('email and password can be changed', function () {
    $this->put(route('admin.settings.credentials'), [
        'current_password' => 'password',
        'email' => 'New@Example.com',
        'password' => 'N3w!Password-2026',
        'password_confirmation' => 'N3w!Password-2026',
    ])->assertSessionHasNoErrors();

    expect($this->user->refresh()->email)->toBe('new@example.com')
        ->and(Hash::check('N3w!Password-2026', $this->user->password))->toBeTrue();
});

test('the website and the admin open in the theme the visitor chose', function (string $url) {
    $html = fn (string $theme): string => (string) $this->withUnencryptedCookie('appearance', $theme)->get($url)->assertOk()->getContent();

    expect($html('dark'))->toMatch('/<html[^>]*class="dark"/')
        ->and($html('light'))->not->toMatch('/<html[^>]*class="[^"]*dark/');
})->with(['/contact', '/admin/settings']);

test('every icon the browser is told about exists', function () {
    $html = (string) $this->get(route('admin.settings.edit'))->assertOk()->getContent();
    preg_match_all('#<link rel="(?:icon|apple-touch-icon|manifest)" href="/([^"?]+)#', $html, $links);
    $icons = array_column(json_decode((string) file_get_contents(public_path('site.webmanifest')), true)['icons'], 'src');

    expect($links[1])->toHaveCount(5);

    foreach ([...$links[1], ...$icons] as $file) {
        expect(public_path(ltrim($file, '/')))->toBeFile();
    }
});
