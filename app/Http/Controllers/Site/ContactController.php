<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Inquiry\Contact;
use App\Services\FieldLimits;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
            Contact::create($request->only('name', 'email', 'phone', 'message'));
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Thank you — we will be in touch shortly.']);
        Inertia::flash('inquiry_sent', true);

        return back();
    }
}
