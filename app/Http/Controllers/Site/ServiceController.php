<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Services\Seo\SeoBuilder;
use App\Services\Seo\StructuredData;
use App\Support\Markdown;
use Inertia\Inertia;
use Inertia\Response;

class ServiceController extends Controller
{
    public function index(): Response
    {
        $services = Service::query()->published()->with('image')->get();
        $breadcrumbs = [['name' => 'Home', 'url' => '/'], ['name' => 'Services', 'url' => '/services']];

        return Inertia::render('public/services/index', [
            'services' => $services->map(fn (Service $service): array => [
                'id' => $service->id,
                'title' => $service->title,
                'summary' => $service->summary,
                'icon' => $service->icon,
                'url' => $service->publicPath(),
                'image' => $service->image?->toPayload($service->title),
            ])->all(),
            'seo' => SeoBuilder::make('Our services')
                ->description($services->pluck('title')->implode(', '))
                ->canonical(url()->to('/services'))
                ->breadcrumbs($breadcrumbs)
                ->schema(StructuredData::webPage('Our services', null, 'CollectionPage'))
                ->toArray(),
        ]);
    }

    public function show(Service $service): Response
    {
        abort_unless($service->is_published, 404);

        $service->load(['image', 'seo.ogImage']);
        $others = Service::query()->published()->whereKeyNot($service->id)->limit(3)->get(['id', 'title', 'slug', 'summary', 'icon']);

        $breadcrumbs = [
            ['name' => 'Home', 'url' => '/'],
            ['name' => 'Services', 'url' => '/services'],
            ['name' => $service->title, 'url' => $service->publicPath()],
        ];

        return Inertia::render('public/services/show', [
            'service' => [
                'title' => $service->title,
                'summary' => $service->summary,
                'icon' => $service->icon,
                'description_html' => Markdown::toHtml($service->description),
                'image' => $service->image?->toPayload($service->title),
            ],
            'others' => $others->map(fn (Service $other): array => [
                'id' => $other->id, 'title' => $other->title, 'summary' => $other->summary, 'icon' => $other->icon, 'url' => $other->publicPath(),
            ])->all(),
            'seo' => SeoBuilder::make($service->title)
                ->description($service->summary ?: Markdown::excerpt($service->description))
                ->canonical(url()->to($service->publicPath()))
                ->image($service->image)
                ->withMeta($service->seo)
                ->breadcrumbs($breadcrumbs)
                ->schema(array_filter([
                    '@type' => 'Service',
                    'name' => $service->title,
                    'description' => $service->summary,
                    'url' => url()->to($service->publicPath()),
                    'provider' => ['@id' => StructuredData::organizationId()],
                ]))
                ->toArray(),
        ]);
    }
}
