<?php

namespace App\Notifications;

use App\Models\Inquiry\Contact;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Tells the address in Website settings about a new enquiry. */
class NewEnquiryNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Contact $enquiry)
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
        $name = (string) $this->enquiry->getAttribute('name');
        $email = (string) $this->enquiry->getAttribute('email');

        return (new MailMessage)
            ->subject('New enquiry from '.$name)
            ->replyTo($email, $name)
            ->greeting('New enquiry')
            ->line('From: '.$name.' · '.$email.' · '.$this->enquiry->getAttribute('phone'))
            ->line((string) $this->enquiry->getAttribute('message'))
            ->action('Open in the admin', route('admin.enquiries.show', $this->enquiry));
    }
}
