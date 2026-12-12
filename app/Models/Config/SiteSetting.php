<?php

namespace App\Models\Config;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SiteSetting extends Model
{
    /** @use HasFactory<Factory<static>> */
    use HasFactory;

    protected $fillable = [
        'header_phone',
        'footer_phone',
        'footer_email',
        'enquiry_email',
        'whatsapp_number',
        'messenger_link',
        'trade_license_number',
        'logo',
        'logo_inverse',
        'office_address',
        'office_hours',
        'facebook_url',
        'instagram_url',
        'linkedin_url',
        'youtube_url',
        'x_url',
        'footer_about',
        'copyright_text',
    ];
}
