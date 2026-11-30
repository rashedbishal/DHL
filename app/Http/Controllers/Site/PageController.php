<?php

namespace App\Http\Controllers\Site;

use App\Cms\SectionHydrator;
use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Services\Seo\SeoBuilder;
use App\Services\Seo\StructuredData;
use App\Support\Settings\SettingsRepository;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function __construct(private SectionHydrator $hydrator, private SettingsRepository $settings) {}

    public function home(): Response
    {
        $page = Page::query()->where('is_homepage', true)->with(['sections', 'seo.ogImage'])->first();

        $hydrated = $page && $page->is_published ? $this->hydrator->hydrate($page) : ['sections' => [], 'schema' => []];
        $siteName = (string) $this->settings->get('site_name');

        $seo = SeoBuilder::make($siteName)
            ->title($this->settings->get('tagline') ? $siteName.' — '.$this->settings->get('tagline') : $siteName, false)
            ->description($this->settings->get('site_description'))
            ->canonical(url()->to('/'))
            ->withMeta($page?->seo)
            ->schema(StructuredData::organization())
            ->schema(StructuredData::website())
            ->schema(StructuredData::webPage($siteName, $this->settings->get('site_description')));

        foreach ($hydrated['schema'] as $node) {
            $seo->schema($node);
        }

        return Inertia::render('public/page', [
            'page' => ['title' => $page->title ?? $siteName, 'is_homepage' => true, 'overlay_header' => $page && SectionHydrator::startsWithHero($page)],
            'sections' => $hydrated['sections'],
            'seo' => $seo->toArray(),
        ]);
    }

    public function show(string $slug): Response
    {
        $page = Page::query()
            ->published()
            ->where('slug', $slug)
            ->where(fn ($query) => $query->whereNull('is_homepage')->orWhere('is_homepage', false))
            ->with(['sections', 'seo.ogImage'])
            ->firstOrFail();

        $hydrated = $this->hydrator->hydrate($page);
        $breadcrumbs = [['name' => 'Home', 'url' => '/'], ['name' => $page->title, 'url' => $page->publicPath()]];
        $isContact = collect($hydrated['sections'])->contains('type', 'contact');

        $seo = SeoBuilder::make($page->title)
            ->description(collect($hydrated['sections'])->pluck('data.subheading')->filter()->first()
                ?? strip_tags((string) collect($hydrated['sections'])->pluck('data.body')->filter()->first()))
            ->canonical(url()->to($page->publicPath()))
            ->withMeta($page->seo)
            ->breadcrumbs($breadcrumbs)
            ->schema(StructuredData::webPage($page->title, null, $isContact ? 'ContactPage' : 'WebPage'));

        foreach ($hydrated['schema'] as $node) {
            $seo->schema($node);
        }

        if ($isContact) {
            $seo->schema(StructuredData::organization());
        }

        return Inertia::render('public/page', [
            'page' => ['title' => $page->title, 'is_homepage' => false, 'overlay_header' => SectionHydrator::startsWithHero($page)],
            'sections' => $hydrated['sections'],
            'seo' => $seo->toArray(),
        ]);
    }
}
