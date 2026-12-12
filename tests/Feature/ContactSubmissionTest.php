<?php

use App\Models\Inquiry\Contact;

$valid = ['name' => 'Test', 'email' => 'test@example.com', 'phone' => '01700000000', 'message' => 'Hello'];

test('an enquiry is saved', function () use ($valid) {
    $this->post(route('contact.store'), $valid)->assertSessionHasNoErrors();

    expect(Contact::sole()->only(array_keys($valid)))->toBe($valid);
});

test('name, email, phone and message are required', function () {
    $this->post(route('contact.store'), [])
        ->assertSessionHasErrors(['name', 'email', 'phone', 'message']);
});

test('a filled honeypot is silently dropped', function () use ($valid) {
    $this->post(route('contact.store'), [...$valid, 'website' => 'spam'])->assertSessionHasNoErrors();

    expect(Contact::count())->toBe(0);
});

test('submissions are rate limited', function () use ($valid) {
    foreach (range(1, 3) as $attempt) {
        $this->post(route('contact.store'), $valid);
    }

    $this->post(route('contact.store'), $valid)->assertTooManyRequests();
});
