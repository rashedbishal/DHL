@php
    $props = $page['props'] ?? [];
    $isPublic = str_starts_with($page['component'] ?? '', 'public/');
    // Only public pages carry an SEO payload; admin forms reuse the "seo" key for form values.
    $seo = $isPublic && is_array($props['seo'] ?? null) && isset($props['seo']['title'], $props['seo']['robots'])
        ? $props['seo']
        : null;
    $site = is_array($props['site'] ?? null) ? $props['site'] : [];

    // Preload the largest above-the-fold image so it is discovered before JavaScript runs (LCP).
    $lcpImage = match ($page['component'] ?? null) {
        'public/home' => $props['slides'][0]['image'] ?? null,
        'public/projects/show' => $props['project']['cover_image'] ?? null,
        default => null,
    };
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Follow the device before anything is drawn, unless the visitor chose a theme. --}}
        <script nonce="{{ Vite::cspNonce() }}">
            (function() {
                const appearance = @json($appearance ?? 'system');

                if (appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                    document.documentElement.classList.add('dark');
                }
            })();
        </script>

        <style>
            html { background-color: #ffffff; }
            html.dark { background-color: #14163f; }
        </style>

        @if (! empty($site['favicon']))
            <link rel="icon" href="{{ $site['favicon'] }}">
            <link rel="apple-touch-icon" href="{{ $site['favicon'] }}">
        @else
            {{-- Raise the number when the icons change: browsers keep old ones for a long time. --}}
            <link rel="icon" href="/favicon.ico?v=3" sizes="48x48">
            <link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml" sizes="any">
            <link rel="icon" href="/favicon-96x96.png?v=3" type="image/png" sizes="96x96">
            <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" sizes="180x180">
            <link rel="manifest" href="/site.webmanifest?v=3">
        @endif

        {{-- The header is white in both themes. --}}
        <meta name="theme-color" content="#ffffff">

        @if (is_array($lcpImage) && ! empty($lcpImage['url']))
            <link rel="preload" as="image" fetchpriority="high" href="{{ $lcpImage['url'] }}"
                @if (! empty($lcpImage['srcset'])) imagesrcset="{{ $lcpImage['srcset'] }}" imagesizes="100vw" @endif>
        @endif

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])

        <x-inertia::head>
            {{-- Rendered only when SSR is unavailable; SSR emits the same tags from the <Seo> component. --}}
            @if ($seo)
                <title>{{ $seo['title'] }}</title>
                @if (! empty($seo['description']))
                    <meta data-inertia="description" name="description" content="{{ $seo['description'] }}">
                @endif
                @if (! empty($seo['keywords']))
                    <meta data-inertia="keywords" name="keywords" content="{{ $seo['keywords'] }}">
                @endif
                <meta data-inertia="robots" name="robots" content="{{ $seo['robots'] }}">
                @if (! empty($seo['canonical']))
                    <link data-inertia="canonical" rel="canonical" href="{{ $seo['canonical'] }}">
                @endif
                @foreach (($seo['og'] ?? []) as $key => $value)
                    <meta data-inertia="og:{{ $key }}" property="og:{{ $key }}" content="{{ $value }}">
                @endforeach
                <meta data-inertia="twitter:card" name="twitter:card" content="{{ $seo['twitter_card'] }}">
                @if (! empty($seo['verification']['google']))
                    <meta data-inertia="google-site-verification" name="google-site-verification" content="{{ $seo['verification']['google'] }}">
                @endif
                @if (! empty($seo['verification']['bing']))
                    <meta data-inertia="msvalidate.01" name="msvalidate.01" content="{{ $seo['verification']['bing'] }}">
                @endif
                @if (! empty($seo['json_ld']))
                    {{-- json_ld is produced by StructuredData::encode() with JSON_HEX_TAG, so it cannot break out of the script element. --}}
                    <script data-inertia="json-ld" type="application/ld+json">{!! $seo['json_ld'] !!}</script>
                @endif
            @else
                <title>{{ $site['name'] ?? config('app.name', 'Laravel') }}</title>
                <meta name="robots" content="noindex,nofollow">
            @endif
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
