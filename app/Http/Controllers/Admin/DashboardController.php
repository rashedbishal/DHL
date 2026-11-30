<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ListingType;
use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $propertyStats = Property::query()
            ->toBase()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) as published')
            ->selectRaw('SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) as featured')
            ->selectRaw('SUM(CASE WHEN listing_type = ? THEN 1 ELSE 0 END) as for_sale', [ListingType::Sale->value])
            ->selectRaw('SUM(CASE WHEN listing_type = ? THEN 1 ELSE 0 END) as for_rent', [ListingType::Rent->value])
            ->first();

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'properties' => (int) $propertyStats->total,
                'published' => (int) $propertyStats->published,
                'featured' => (int) $propertyStats->featured,
                'for_sale' => (int) $propertyStats->for_sale,
                'for_rent' => (int) $propertyStats->for_rent,
                'projects' => Project::query()->count(),
                'posts' => Post::query()->count(),
                'unread_inquiries' => Inquiry::query()->whereNull('read_at')->count(),
                'inquiries_30_days' => Inquiry::query()->where('created_at', '>=', now()->subDays(30))->count(),
            ],
            'recentInquiries' => Inquiry::query()->with('property:id,title')->latest('id')->limit(6)->get()
                ->map(fn (Inquiry $inquiry): array => [
                    'id' => $inquiry->id,
                    'name' => $inquiry->name,
                    'type' => $inquiry->type->label(),
                    'property' => $inquiry->property?->title,
                    'unread' => $inquiry->read_at === null,
                    'received' => $inquiry->created_at?->diffForHumans(),
                ]),
            'recentProperties' => Property::query()->with(['thumbnail', 'location'])->latest('id')->limit(5)->get()
                ->map(fn (Property $property): array => [
                    'id' => $property->id,
                    'title' => $property->title,
                    'location' => $property->location->name,
                    'listing_type' => $property->listing_type->label(),
                    'is_published' => $property->is_published,
                    'thumbnail' => $property->thumbnail?->toPayload(),
                ]),
        ]);
    }
}
