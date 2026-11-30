<?php

namespace App\Cms;

/**
 * Curated icon set for services and amenities. Keys match the icon map in
 * resources/js/components/site/icon.tsx so only these icons are bundled.
 */
class Icons
{
    /**
     * @var array<string, string>
     */
    public const OPTIONS = [
        'home' => 'Home', 'building' => 'Building', 'key' => 'Key', 'landmark' => 'Landmark',
        'hammer' => 'Construction', 'ruler' => 'Measurements', 'paint' => 'Interior design', 'handshake' => 'Handshake',
        'briefcase' => 'Briefcase', 'chart' => 'Investment', 'shield' => 'Security', 'sparkles' => 'Premium',
        'trees' => 'Garden', 'waves' => 'Pool', 'dumbbell' => 'Gym', 'car' => 'Parking', 'wifi' => 'Internet',
        'snowflake' => 'Air conditioning', 'flame' => 'Fireplace / gas', 'sun' => 'Sunlight / solar', 'camera' => 'CCTV',
        'baby' => 'Kids area', 'paw' => 'Pet friendly', 'utensils' => 'Kitchen / dining', 'sofa' => 'Furnished',
        'bath' => 'Bathroom', 'bed' => 'Bedroom', 'elevator' => 'Elevator', 'zap' => 'Power backup',
        'mountain' => 'View', 'map' => 'Location', 'compass' => 'Advisory', 'file' => 'Legal / documents',
        'calculator' => 'Valuation', 'gem' => 'Luxury', 'users' => 'Community', 'lock' => 'Gated', 'phone' => 'Support',
    ];
}
