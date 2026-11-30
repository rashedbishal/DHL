<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Models\BlogCategory;
use App\Models\Location;
use App\Models\Page;
use App\Models\Post;
use App\Models\Project;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Service;
use App\Support\Settings\SettingsRepository;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

class SitemapController extends Controller
{
    public function sitemap(): Response
    {
        $xml = Cache::remember('cms.sitemap', now()->addMinutes(15), fn (): string => $this->build());

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    public function robots(SettingsRepository $settings): Response
    {
        $lines = ['User-agent: *'];

        if ($settings->get('seo_allow_indexing', true)) {
            array_push($lines, 'Disallow: /admin', 'Disallow: /login', 'Disallow: /forgot-password', 'Disallow: /reset-password', 'Disallow: /settings', 'Disallow: /*?*sort=');
        } else {
            $lines[] = 'Disallow: /';
        }

        if ($extra = trim((string) $settings->get('robots_txt_extra'))) {
            $lines[] = '';
            $lines[] = $extra;
        }

        $lines[] = '';
        $lines[] = 'Sitemap: '.url()->to('/sitemap.xml');

        return response(implode("\n", $lines)."\n", 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    private function build(): string
    {
        $urls = [];
        $homepage = Page::query()->where('is_homepage', true)->first();
        $urls[] = ['loc' => url()->to('/'), 'lastmod' => $homepage?->updated_at];

        foreach (['/properties', '/buy', '/rent', '/projects', '/services', '/locations', '/blog'] as $path) {
            $urls[] = ['loc' => url()->to($path), 'lastmod' => null];
        }

        $sources = [
            Page::query()->published()->where(fn (Builder $query) => $query->whereNull('is_homepage')->orWhere('is_homepage', false)),
            Property::query()->published(),
            Project::query()->published(),
            Service::query()->published(),
            Post::query()->published(),
            PropertyType::query()->whereHas('properties', fn (Builder $query) => $query->where('is_published', true)),
            Location::query()->whereHas('properties', fn (Builder $query) => $query->where('is_published', true)),
            BlogCategory::query()->whereHas('posts', fn (Builder $query) => $query->published()),
        ];

        foreach ($sources as $query) {
            $model = $query->getModel();
            $query->whereDoesntHave('seo', fn (Builder $seo) => $seo->where('robots_index', false))
                ->select([$model->getQualifiedKeyName(), $model->qualifyColumn('slug'), $model->qualifyColumn('updated_at')])
                ->orderBy($model->getQualifiedKeyName())
                ->each(function (Model $item) use (&$urls): void {
                    if ($path = $item->publicPath()) {
                        $urls[] = ['loc' => url()->to($path), 'lastmod' => $item->updated_at];
                    }
                }, 500);
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";

        foreach ($urls as $url) {
            $xml .= '  <url><loc>'.htmlspecialchars($url['loc'], ENT_XML1).'</loc>'
                .($url['lastmod'] ? '<lastmod>'.$url['lastmod']->toAtomString().'</lastmod>' : '')
                .'</url>'."\n";
        }

        return $xml.'</urlset>'."\n";
    }
}
