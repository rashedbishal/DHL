<?php

use App\Models\Config\SiteSetting;
use App\Models\Inquiry\Contact;
use App\Notifications\NewEnquiryNotification;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;

beforeEach(fn () => Notification::fake());

$enquiry = ['name' => 'Visitor', 'email' => 'visitor@example.com', 'phone' => '01712345678', 'message' => 'Is it available?'];

test('a new enquiry is emailed to the enquiry address', function () use ($enquiry) {
    SiteSetting::forceCreate(['id' => 1, 'enquiry_email' => 'sales@example.com']);

    $this->post(route('contact.store'), $enquiry)->assertSessionHasNoErrors();

    Notification::assertSentTo(new AnonymousNotifiable, NewEnquiryNotification::class,
        fn ($notification, $channels, $notifiable) => $notifiable->routes['mail'] === 'sales@example.com');
});

test('nothing is sent without an address, or for spam', function () use ($enquiry) {
    $this->post(route('contact.store'), $enquiry);
    SiteSetting::forceCreate(['id' => 1, 'enquiry_email' => 'sales@example.com']);
    $this->post(route('contact.store'), [...$enquiry, 'website' => 'spam']);

    Notification::assertNothingSent();
    expect(Contact::count())->toBe(1);
});

test('the email replies to the visitor and links to the enquiry', function () use ($enquiry) {
    $contact = Contact::create($enquiry);
    $mail = (new NewEnquiryNotification($contact))->toMail(new AnonymousNotifiable);

    expect($mail->replyTo)->toBe([['visitor@example.com', 'Visitor']])
        ->and($mail->introLines)->toContain('Is it available?')
        ->and($mail->actionUrl)->toBe(route('admin.enquiries.show', $contact));
});
