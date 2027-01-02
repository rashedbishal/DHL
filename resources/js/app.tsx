import { createInertiaApp } from '@inertiajs/react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { StrictMode, type ComponentType } from 'react';
import { lazy, Suspense } from 'react';
import { FloatingScrollbar } from '@/components/floating-scrollbar';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import PublicLayout from '@/layouts/public-layout';

/**
 * Admin and auth layouts are code-split so public visitors never download the
 * admin shell. These areas are client-rendered (SSR is disabled for them
 * server-side), which makes lazy loading safe.
 */
// Layout props vary per layout (breadcrumbs, title, …), so they are passed through untyped.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyLayout = ComponentType<any>;

function lazyLayout(loader: () => Promise<{ default: AnyLayout }>): AnyLayout {
    const Component = lazy(loader);

    return function LazyLayout(props: Record<string, unknown>) {
        return (
            <Suspense fallback={null}>
                <Component {...props} />
            </Suspense>
        );
    };
}

const AppLayout = lazyLayout(() => import('@/layouts/app-layout'));
const AuthLayout = lazyLayout(() => import('@/layouts/auth-layout'));
const SettingsLayout = lazyLayout(() => import('@/layouts/settings/layout'));

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

type InertiaContainer = HTMLElement & {
    __dhlInertiaRoot?: Root;
};

void createInertiaApp({
    // Public pages supply complete, CMS-controlled SEO titles; admin pages get a suffix.
    title: (title, page) => {
        if (page?.component?.startsWith('public/')) {
            return title;
        }

        const name =
            (page?.props as { name?: string } | undefined)?.name ?? appName;

        return title ? `${title} · ${name} Admin` : `${name} Admin`;
    },
    layout: (name) => {
        switch (true) {
            case name.startsWith('public/'):
                return PublicLayout;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    setup({ el, App, props }) {
        const app = (
            <StrictMode>
                <TooltipProvider delayDuration={0}>
                    <App {...props} />
                    <Toaster />
                    <FloatingScrollbar />
                </TooltipProvider>
            </StrictMode>
        );

        if (!el) return app;

        // Vite's dev server can evaluate this entry twice in one page load
        // (the plain URL and a `?t=` hot-update URL). Rendering again while
        // the first boot is still hydrating makes React discard the
        // server-rendered markup ("early update, before anything was able to
        // hydrate"), so only the first boot renders.
        const booted = window as Window & { __dhlInertiaBooted?: boolean };
        if (booted.__dhlInertiaBooted) return;
        booted.__dhlInertiaBooted = true;

        const container = el as InertiaContainer;
        if (container.__dhlInertiaRoot) {
            container.__dhlInertiaRoot.render(app);
            return;
        }

        if (container.hasAttribute('data-server-rendered')) {
            container.__dhlInertiaRoot = hydrateRoot(container, app);
            return;
        }

        const root = createRoot(container);
        container.__dhlInertiaRoot = root;
        root.render(app);
    },
    progress: {
        color: '#a67c45',
    },
});

// This will set light / dark mode on load (admin area only; the public site is always light).
initializeTheme();
