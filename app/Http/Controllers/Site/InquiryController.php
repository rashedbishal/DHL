<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Http\Requests\Site\StoreInquiryRequest;
use App\Models\Inquiry;
use App\Notifications\NewInquiryNotification;
use App\Support\Settings\SettingsRepository;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Inertia\Inertia;

class InquiryController extends Controller
{
    public function store(StoreInquiryRequest $request, SettingsRepository $settings): RedirectResponse
    {
        if (! $request->isLikelySpam()) {
            $inquiry = new Inquiry($request->safe()->except('website'));
            $inquiry->ip_address = $request->ip();
            $inquiry->user_agent = Str::limit((string) $request->userAgent(), 490, '');
            $inquiry->source_url = $this->sameSiteReferer($request->headers->get('referer'));
            $inquiry->save();

            if ($recipient = $settings->get('inquiry_notification_email')) {
                Notification::route('mail', $recipient)->notify(new NewInquiryNotification($inquiry));
            }
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Thank you — we will be in touch shortly.']);
        Inertia::flash('inquiry_sent', true);

        return back();
    }

    private function sameSiteReferer(?string $referer): ?string
    {
        if ($referer === null || parse_url($referer, PHP_URL_HOST) !== request()->getHost()) {
            return null;
        }

        return Str::limit($referer, 2000, '');
    }
}
