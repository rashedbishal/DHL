<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Config\SiteSetting;
use App\Models\Inquiry\Contact;
use App\Notifications\NewEnquiryNotification;
use App\Services\FieldLimits;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;

class ContactController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'name' => ['required', 'string', FieldLimits::max('contact.name')],
            'email' => ['required', 'email', FieldLimits::max('contact.email')],
            'phone' => ['required', 'string', FieldLimits::max('contact.phone')],
            'message' => ['required', 'string', FieldLimits::max('contact.message')],
        ]);

        // The honeypot field is invisible to people; bots that fill it are ignored.
        if (! filled($request->input('website'))) {
            $this->notify(Contact::create($request->only('name', 'email', 'phone', 'message')));
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Thank you — we will be in touch shortly.']);
        Inertia::flash('inquiry_sent', true);

        return back();
    }

    /** The enquiry is already saved, so a mail problem must not fail the visitor's request. */
    private function notify(Contact $enquiry): void
    {
        $recipient = SiteSetting::query()->find(1)?->getAttribute('enquiry_email');

        if (! $recipient) {
            return;
        }

        try {
            Notification::route('mail', $recipient)->notify(new NewEnquiryNotification($enquiry));
        } catch (\Throwable $e) {
            report($e);
        }
    }
}
