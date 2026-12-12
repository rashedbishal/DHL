<?php

namespace Database\Seeders;

use App\Models\Config\Facility;
use App\Models\Config\Location;
use App\Models\Config\ProjectType;
use App\Models\Config\Tag;
use App\Models\Visual\Gallery;
use Illuminate\Database\Seeder;

/**
 * Lists the CMS depends on. Safe to run repeatedly.
 */
class ReferenceSeeder extends Seeder
{
    private const PROJECT_TYPES = ['Handover Project', 'Ongoing Project', 'Upcoming Project'];

    /** Order matters: gallery ids 1-4 decide the storage folder of each upload. */
    private const GALLERIES = ['Project Handover', 'Project Inauguration', 'Construction Images', 'Events & Activities'];

    private const DISTRICTS = [
        // Dhaka division
        'Dhaka', 'Faridpur', 'Gazipur', 'Gopalganj', 'Kishoreganj', 'Madaripur', 'Manikganj',
        'Munshiganj', 'Narayanganj', 'Narsingdi', 'Rajbari', 'Shariatpur', 'Tangail',
        // Chattogram division
        'Bandarban', 'Brahmanbaria', 'Chandpur', 'Chattogram', "Cox's Bazar", 'Cumilla', 'Feni',
        'Khagrachhari', 'Lakshmipur', 'Noakhali', 'Rangamati',
        // Rajshahi division
        'Bogura', 'Chapainawabganj', 'Joypurhat', 'Naogaon', 'Natore', 'Pabna', 'Rajshahi', 'Sirajganj',
        // Khulna division
        'Bagerhat', 'Chuadanga', 'Jashore', 'Jhenaidah', 'Khulna', 'Kushtia', 'Magura', 'Meherpur',
        'Narail', 'Satkhira',
        // Barishal division
        'Barguna', 'Barishal', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur',
        // Sylhet division
        'Habiganj', 'Moulvibazar', 'Sunamganj', 'Sylhet',
        // Rangpur division
        'Dinajpur', 'Gaibandha', 'Kurigram', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Rangpur', 'Thakurgaon',
        // Mymensingh division
        'Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur',
    ];

    private const FACILITIES = [
        'Swimming Pool', 'Gymnasium', 'Rooftop Garden', 'Children Playground', 'Community Hall',
        'Power Backup', 'CCTV Surveillance', 'Intercom', 'Lift', 'Car Parking', 'Security Guard',
        'Library', 'Cafeteria', 'Jogging Track', 'Badminton Court', 'Basketball Court',
        'Indoor Games Room', 'Spa & Wellness Center', 'Steam Room', 'Conference Room',
    ];

    private const TAGS = [
        'Luxury Apartments' => 'High-end luxury residential properties',
        'Affordable Housing' => 'Budget-friendly residential options',
        'Commercial Space' => 'Office and retail spaces',
        'Waterfront Property' => 'Properties with water views',
        'Green Building' => 'Eco-friendly and sustainable buildings',
        'Smart Home' => 'Technology-enabled residences',
        'Gated Community' => 'Secure residential communities',
        'High Rise' => 'Tall building developments',
        'Family Friendly' => 'Ideal for families with children',
        'Investment Property' => 'Great for investment purposes',
    ];

    public function run(): void
    {
        foreach (self::PROJECT_TYPES as $name) {
            ProjectType::firstOrCreate(['name' => $name]);
        }

        foreach (self::GALLERIES as $type) {
            Gallery::firstOrCreate(['type' => $type]);
        }

        foreach (self::DISTRICTS as $name) {
            Location::firstOrCreate(['name' => $name]);
        }

        foreach (self::FACILITIES as $name) {
            Facility::firstOrCreate(['name' => $name]);
        }

        foreach (self::TAGS as $name => $description) {
            Tag::firstOrCreate(['name' => $name], ['description' => $description]);
        }
    }
}
