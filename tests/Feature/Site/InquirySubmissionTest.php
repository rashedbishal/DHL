<?php

use App\Models\Inquiry;
use App\Models\Project;
use App\Models\Property;
use App\Notifications\NewInquiryNotification;
use App\Support\Settings\SettingsRepository;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;

beforeEach(function () {
    RateLimiter::clear('inquiry-minute|127.0.0.1');
});

test('a general enquiry is stored with request metadata', function () {
    $this->from('/contact')->post(route('inquiries.store'), [
        'type' => 'general',
        'name' => 'Jane Visitor',
        'email' => 'jane@example.com',
        'phone' => '+1 (555) 010-0200',
        'message' => 'I would like to sell my apartment.',
    ])->assertRedirect('/contact');

    $inquiry = Inquiry::query()->sole();

    expect($inquiry->type->value)->toBe('general')
        ->and($inquiry->ip_address)->toBe('127.0.0.1')
        ->and($inquiry->read_at)->toBeNull();
});

test('a viewing request requires a future preferred date and is linked to the property', function () {
    $property = Property::factory()->create();

    $this->post(route('inquiries.store'), ['type' => 'viewing', 'name' => 'Jo', 'email' => 'jo@example.com', 'property_id' => $property->id])
        ->assertSessionHasErrors(['preferred_date' => 'Please choose a preferred viewing date.']);

    $this->post(route('inquiries.store'), ['type' => 'viewing', 'name' => 'Jo', 'email' => 'jo@example.com', 'property_id' => $property->id, 'preferred_date' => now()->subDay()->toDateString()])
        ->assertSessionHasErrors('preferred_date');

    $this->post(route('inquiries.store'), ['type' => 'viewing', 'name' => 'Jo', 'email' => 'jo@example.com', 'property_id' => $property->id, 'preferred_date' => now()->addDays(3)->toDateString(), 'preferred_time' => 'morning'])
        ->assertSessionHasNoErrors();

    expect(Inquiry::query()->sole()->property_id)->toBe($property->id);
});

test('enquiries validate required fields', function () {
    $this->post(route('inquiries.store'), ['type' => 'general'])
        ->assertSessionHasErrors([
            'name' => 'The name field is required.',
            'email' => 'The email field is required.',
            'message' => 'Please tell us how we can help.',
        ]);

    expect(Inquiry::query()->count())->toBe(0);
});

test('enquiries cannot be attached to unpublished properties', function () {
    $draft = Property::factory()->draft()->create();

    $this->post(route('inquiries.store'), ['type' => 'property', 'name' => 'Jo', 'email' => 'jo@example.com', 'property_id' => $draft->id])
        ->assertSessionHasErrors(['property_id' => 'This property is no longer available.']);
});

test('honeypot submissions are silently discarded', function () {
    $this->post(route('inquiries.store'), ['type' => 'general', 'name' => 'Bot', 'email' => 'bot@example.com', 'message' => 'Buy now', 'website' => 'http://spam.example'])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect(Inquiry::query()->count())->toBe(0);
});

test('enquiry submissions are rate limited per ip', function () {
    $payload = ['type' => 'general', 'name' => 'Jo', 'email' => 'jo@example.com', 'message' => 'Hi'];

    foreach (range(1, 3) as $attempt) {
        $this->post(route('inquiries.store'), $payload)->assertRedirect();
    }

    $this->post(route('inquiries.store'), $payload)->assertTooManyRequests();
    expect(Inquiry::query()->count())->toBe(3);
});

test('a notification is queued when a recipient is configured', function () {
    Notification::fake();
    app(SettingsRepository::class)->save(['inquiry_notification_email' => 'sales@example.com']);

    $this->post(route('inquiries.store'), ['type' => 'general', 'name' => 'Jo', 'email' => 'jo@example.com', 'message' => 'Hi']);

    Notification::assertSentOnDemand(NewInquiryNotification::class, fn ($notification, $channels, $notifiable) => $notifiable->routes['mail'] === 'sales@example.com');
});

test('enquiry data is never exposed through public pages', function () {
    Inquiry::factory()->create(['email' => 'private-lead@example.com']);

    $this->get('/')->assertDontSee('private-lead@example.com');
    $this->get('/admin/inquiries')->assertRedirect(route('login'));
});

test('the source page is only recorded for same-site referrers', function () {
    $payload = ['type' => 'general', 'name' => 'Jo', 'email' => 'jo@example.com', 'message' => 'Hi'];

    $this->withHeaders(['referer' => url('/properties/harbour-loft'), 'User-Agent' => 'TestBrowser/1.0'])
        ->post(route('inquiries.store'), $payload)
        ->assertSessionHasNoErrors();

    $this->withHeaders(['referer' => 'https://evil.example.com/page'])
        ->post(route('inquiries.store'), $payload)
        ->assertSessionHasNoErrors();

    [$sameSite, $external] = Inquiry::query()->orderBy('id')->get();

    expect($sameSite->source_url)->toBe(url('/properties/harbour-loft'))
        ->and($sameSite->user_agent)->toBe('TestBrowser/1.0')
        ->and($external->source_url)->toBeNull();
});

test('phone numbers must look like phone numbers', function () {
    $this->post(route('inquiries.store'), ['type' => 'general', 'name' => 'Jo', 'email' => 'jo@example.com', 'message' => 'Hi', 'phone' => 'call me maybe'])
        ->assertSessionHasErrors('phone');

    expect(Inquiry::query()->count())->toBe(0);
});

test('an enquiry can be linked to a published project only', function () {
    $draft = Project::factory()->create(['is_published' => false]);

    $this->post(route('inquiries.store'), ['type' => 'property', 'name' => 'Jo', 'email' => 'jo@example.com', 'project_id' => $draft->id])
        ->assertSessionHasErrors('project_id');

    $project = Project::factory()->create();

    $this->post(route('inquiries.store'), ['type' => 'property', 'name' => 'Jo', 'email' => 'jo@example.com', 'project_id' => $project->id])
        ->assertSessionHasNoErrors();

    expect(Inquiry::query()->sole()->project_id)->toBe($project->id);
});

test('no notification is sent when no recipient is configured', function () {
    Notification::fake();

    $this->post(route('inquiries.store'), ['type' => 'general', 'name' => 'Jo', 'email' => 'jo@example.com', 'message' => 'Hi'])->assertRedirect();

    expect(Inquiry::query()->count())->toBe(1);
    Notification::assertNothingSent();
});

test('the notification email summarises the enquiry and links to the dashboard', function () {
    $property = Property::factory()->create(['title' => 'Harbour Loft']);
    $date = now()->addDays(3);
    $inquiry = Inquiry::factory()->create([
        'type' => 'viewing',
        'name' => 'Jo Buyer',
        'email' => 'jo@example.com',
        'phone' => '+1 555 0100',
        'property_id' => $property->id,
        'preferred_date' => $date->toDateString(),
        'preferred_time' => 'morning',
    ]);

    $mail = (new NewInquiryNotification($inquiry))->toMail(new AnonymousNotifiable);

    expect($mail->subject)->toBe('New viewing request from Jo Buyer')
        ->and($mail->introLines)->toContain('From: Jo Buyer <jo@example.com> · +1 555 0100')
        ->and($mail->introLines)->toContain('Property: Harbour Loft')
        ->and($mail->introLines)->toContain('Preferred date: '.$date->format('j M Y').' morning')
        ->and($mail->actionUrl)->toBe(route('admin.inquiries.show', $inquiry));
});
