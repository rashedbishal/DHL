<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Career\JobApplication;
use App\Models\Config\DataGap;
use App\Models\Inquiry\Contact;
use App\Models\Properties\Project;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $since = now()->subDays(30);

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'projects' => Project::query()->count(),
                'featured' => Project::query()->where('isFeatured', true)->count(),
                'to_confirm' => DataGap::query()->open()->count(),
                'enquiries' => Contact::query()->count(),
                'enquiries_30_days' => Contact::query()->where('created_at', '>=', $since)->count(),
                'applications' => JobApplication::query()->count(),
                'applications_30_days' => JobApplication::query()->where('created_at', '>=', $since)->count(),
            ],
        ]);
    }
}
