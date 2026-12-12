<?php

namespace App\Http\Controllers\Site;

use App\Http\Controllers\Controller;
use App\Support\Seo;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    /** Empty until the public site is rewired (phase 4). */
    public function home(): Response
    {
        return Inertia::render('public/page', [
            'page' => ['title' => config('app.name'), 'is_homepage' => true, 'overlay_header' => false],
            'sections' => [],
            'seo' => Seo::basic((string) config('app.name'), noindex: true),
        ]);
    }
}
