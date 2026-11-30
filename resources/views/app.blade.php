@php
    $props = $page['props'] ?? [];
    $isPublic = str_starts_with($page['component'] ?? '', 'public/');
    // Only public pages carry an SEO payload; admin forms reuse the "seo" key for form values.
    $seo = $isPublic && is_array($props['seo'] ?? null) && isset($props['seo']['title'], $props['seo']['robots'])
        ? $props['seo']
        : null;
    $site = is_array($props['site'] ?? null) ? $props['site'] : [];
    $hexColor = fn ($value, $fallback) => is_string($value) && preg_match('/^#[0-9a-fA-F]{6}$/', $value) ? $value : $fallback;

    // Preload the largest above-the-fold image so it is discovered before JavaScript runs (LCP).
    $lcpImage = match ($page['component'] ?? null) {
        'public/page' => ($props['sections'][0]['type'] ?? null) === 'hero' ? ($props['sections'][0]['data']['background_image'] ?? null) : null,
        'public/properties/show' => $props['property']['thumbnail'] ?? ($props['property']['images'][0] ?? null),
        'public/projects/show' => $props['project']['cover_image'] ?? null,
        'public/blog/show' => $props['post']['cover_image'] ?? null,
        default => null,
    };
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ! $isPublic && ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        @unless ($isPublic)
            {{-- Inline script to detect system dark mode preference and apply it immediately (admin only) --}}
            <script nonce="{{ Vite::cspNonce() }}">
                (function() {
                    const appearance = @json($appearance ?? 'system');

                    if (appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                        document.documentElement.classList.add('dark');
                    }
                })();
            </script>
        @endunless

        <style>
            html { background-color: oklch(1 0 0); }
            html.dark { background-color: oklch(0.145 0 0); }
            @if ($isPublic)
            :root {
                --site-ink: {{ $hexColor($site['theme']['primary'] ?? null, '#1d2a26') }};
                --site-accent: {{ $hexColor($site['theme']['accent'] ?? null, '#a67c45') }};
                --site-surface: {{ $hexColor($site['theme']['surface'] ?? null, '#f6f2ec') }};
            }
            html { background-color: var(--site-surface); }
            @endif
        </style>

        @if (! empty($site['favicon']))
            <link rel="icon" href="{{ $site['favicon'] }}">
            <link rel="apple-touch-icon" href="{{ $site['favicon'] }}">
        @else
            <link rel="icon" href="/favicon.ico" sizes="any">
            <link rel="icon" href="/favicon.svg" type="image/svg+xml">
            <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        @endif

        @if (is_array($lcpImage) && ! empty($lcpImage['url']))
            <link rel="preload" as="image" fetchpriority="high" href="{{ $lcpImage['url'] }}"
                @if (! empty($lcpImage['srcset'])) imagesrcset="{{ $lcpImage['srcset'] }}" imagesizes="100vw" @endif>
        @endif

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])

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
