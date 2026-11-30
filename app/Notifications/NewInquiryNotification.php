<?php

namespace App\Notifications;

use App\Models\Inquiry;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewInquiryNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Inquiry $inquiry)
    {
        $this->afterCommit();
    }

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $inquiry = $this->inquiry->loadMissing('property:id,title');

        return (new MailMessage)
            ->subject('New '.mb_strtolower($inquiry->type->label()).' from '.$inquiry->name)
            ->greeting('New '.mb_strtolower($inquiry->type->label()))
            ->line('From: '.$inquiry->name.' <'.$inquiry->email.'>'.($inquiry->phone ? ' · '.$inquiry->phone : ''))
            ->when($inquiry->property, fn (MailMessage $mail) => $mail->line('Property: '.$inquiry->property->title))
            ->when($inquiry->preferred_date, fn (MailMessage $mail) => $mail->line('Preferred date: '.$inquiry->preferred_date->format('j M Y').' '.$inquiry->preferred_time))
            ->action('Open in dashboard', route('admin.inquiries.show', $inquiry));
    }
}
