<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Config\Director;
use App\Models\Properties\Project;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    /** Indexable fixed pages: route name => change frequency. */
    private const PAGES = [
        'home' => 'weekly',
        'properties' => 'weekly',
        'properties.upcoming' => 'weekly',
        'properties.ongoing' => 'weekly',
        'properties.handover' => 'monthly',
        'about' => 'monthly',
        'services' => 'monthly',
        'directors' => 'monthly',
        'managing-director' => 'yearly',
        'media' => 'weekly',
        'gallery' => 'monthly',
        'career' => 'weekly',
        'contact' => 'yearly',
        'privacy-policy' => 'yearly',
        'terms-of-service' => 'yearly',
        'refund-policy' => 'yearly',
    ];

    public function sitemap(): Response
    {
        $urls = [];

        foreach (self::PAGES as $name => $frequency) {
            $urls[] = ['loc' => route($name), 'lastmod' => null, 'changefreq' => $frequency];
        }

        foreach (Director::query()->orderBy('sort_order')->orderBy('id')->get() as $director) {
            $urls[] = ['loc' => route('directors.show', $director->id), 'lastmod' => $director->updated_at?->toAtomString(), 'changefreq' => 'monthly'];
        }

        foreach (Project::query()->orderBy('id')->get() as $project) {
            $urls[] = ['loc' => route('projects.show', $project->getAttribute('slug')), 'lastmod' => $project->updated_at?->toAtomString(), 'changefreq' => 'weekly'];
        }

        return response()
            ->view('seo.sitemap', ['urls' => $urls])
            ->header('Content-Type', 'application/xml; charset=UTF-8');
    }

    public function robots(): Response
    {
        $lines = [
            'User-agent: *',
            'Disallow: /admin',
            'Disallow: /settings',
            'Disallow: /login',
            'Disallow: /forgot-password',
            'Disallow: /reset-password',
            'Disallow: /chatbot',
            '',
            'Sitemap: '.route('sitemap'),
        ];

        return response(implode("\n", $lines)."\n")->header('Content-Type', 'text/plain; charset=UTF-8');
    }
}
