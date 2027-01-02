import { usePage } from '@inertiajs/react';
import { ChevronDown, Menu, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import type { MenuLink, SiteData } from '@/types';
import { siteButton, SiteButton } from './site-button';
import { SiteLogo } from './site-logo';
import { SmartLink } from './smart-link';

function isActive(currentUrl: string, href: string): boolean {
    const path = currentUrl.split('?')[0];

    return (
        href !== '/' &&
        href.startsWith('/') &&
        (path === href || path.startsWith(`${href}/`))
    );
}

export function SiteHeader({
    site,
    overlay,
}: {
    site: SiteData;
    overlay: boolean;
}) {
    const { url } = usePage();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const transparent = overlay && !scrolled;
    const links = site.menus.header ?? [];

    return (
        <header
            className={cn(
                'fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,color] duration-500',
                'practice-site-header',
                scrolled && 'practice-site-header-scrolled',
                transparent
                    ? 'border-b border-transparent text-paper'
                    : 'border-b border-line bg-paper/95 text-ink backdrop-blur-sm supports-[backdrop-filter]:bg-paper/85',
            )}
        >
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
            >
                Skip to content
            </a>
            <div className="container-site flex h-18 items-center justify-between gap-6 md:h-20">
                {/* The public theme is dark everywhere, so the light logo always fits. */}
                <SiteLogo site={site} inverse className="shrink-0" />

                <nav aria-label="Main" className="hidden lg:block">
                    <ul className="flex items-center gap-1">
                        {links.map((link) => (
                            <DesktopNavItem
                                key={link.id}
                                link={link}
                                active={isActive(url, link.url)}
                            />
                        ))}
                    </ul>
                </nav>

                <div className="flex items-center gap-3">
                    {site.header.show_phone && site.contact.phone && (
                        <a
                            href={`tel:${site.contact.phone.replace(/[^\d+]/g, '')}`}
                            className="hidden min-h-11 items-center gap-2 text-sm tracking-wide whitespace-nowrap min-[1400px]:inline-flex"
                        >
                            <Phone
                                className="size-4"
                                aria-hidden="true"
                                strokeWidth={1.5}
                            />
                            {site.contact.phone}
                        </a>
                    )}
                    {site.header.cta_label && site.header.cta_url && (
                        <SiteButton
                            href={site.header.cta_url}
                            variant={transparent ? 'outline-light' : 'outline'}
                            className={cn(
                                'hidden h-10 px-5 whitespace-nowrap sm:inline-flex lg:hidden xl:inline-flex',
                                transparent && 'border-transparent',
                            )}
                        >
                            {site.header.cta_label}
                        </SiteButton>
                    )}
                    <MobileMenu site={site} links={links} currentUrl={url} />
                </div>
            </div>
        </header>
    );
}

function DesktopNavItem({ link, active }: { link: MenuLink; active: boolean }) {
    const base = cn(
        'relative inline-flex items-center gap-1 px-2 py-2 text-[0.92rem] tracking-wide whitespace-nowrap transition-opacity hover:opacity-100 xl:px-3',
        active ? 'opacity-100' : 'opacity-80',
        'after:absolute after:inset-x-2 after:-bottom-0.5 after:h-px after:origin-left after:bg-current after:transition-transform after:duration-500 xl:after:inset-x-3',
        active
            ? 'after:scale-x-100'
            : 'after:scale-x-0 hover:after:scale-x-100',
    );

    if (link.children.length === 0) {
        return (
            <li>
                <SmartLink
                    href={link.url}
                    newTab={link.new_tab}
                    className={base}
                    aria-current={active ? 'page' : undefined}
                >
                    {link.label}
                </SmartLink>
            </li>
        );
    }

    return (
        <li className="group/dropdown relative">
            <SmartLink
                href={link.url}
                newTab={link.new_tab}
                className={base}
                aria-haspopup="true"
            >
                {link.label}
                <ChevronDown className="size-3.5" aria-hidden="true" />
            </SmartLink>
            <div className="invisible absolute top-full left-0 pt-3 opacity-0 transition duration-300 group-focus-within/dropdown:visible group-focus-within/dropdown:opacity-100 group-hover/dropdown:visible group-hover/dropdown:opacity-100">
                <ul className="min-w-56 rounded-md border border-line bg-paper p-2 text-ink shadow-[0_24px_48px_-24px_rgb(0_0_0/0.25)]">
                    {link.children.map((child) => (
                        <li key={child.id}>
                            <SmartLink
                                href={child.url}
                                newTab={child.new_tab}
                                className="block rounded px-3 py-2 text-sm hover:bg-sand"
                            >
                                {child.label}
                            </SmartLink>
                        </li>
                    ))}
                </ul>
            </div>
        </li>
    );
}

function MobileMenu({
    site,
    links,
    currentUrl,
}: {
    site: SiteData;
    links: MenuLink[];
    currentUrl: string;
}) {
    return (
        <Sheet>
            <SheetTrigger
                className="inline-flex size-11 items-center justify-center rounded-full lg:hidden"
                aria-label="Open menu"
            >
                <Menu className="size-6" strokeWidth={1.5} />
            </SheetTrigger>
            <SheetContent
                side="right"
                className="w-full border-none bg-night p-0 text-ivory sm:max-w-md [&>button]:hidden"
            >
                <div className="flex h-18 items-center justify-between px-6">
                    <SheetTitle className="font-display text-2xl font-normal text-ivory">
                        {site.name}
                    </SheetTitle>
                    <SheetClose
                        className="inline-flex size-11 items-center justify-center rounded-full"
                        aria-label="Close menu"
                    >
                        <X className="size-6" strokeWidth={1.5} />
                    </SheetClose>
                </div>
                <nav
                    aria-label="Mobile"
                    className="flex-1 overflow-y-auto px-6 pb-10"
                >
                    <ul className="flex flex-col divide-y divide-ivory/10 border-y border-ivory/10">
                        {links.map((link) => (
                            <li key={link.id} className="py-1">
                                <SheetClose asChild>
                                    <SmartLink
                                        href={link.url}
                                        newTab={link.new_tab}
                                        className={cn(
                                            'block py-3 font-display text-3xl',
                                            isActive(currentUrl, link.url)
                                                ? 'text-brass'
                                                : 'text-ivory',
                                        )}
                                    >
                                        {link.label}
                                    </SmartLink>
                                </SheetClose>
                                {link.children.length > 0 && (
                                    <ul className="mb-3 flex flex-col gap-1 pl-1">
                                        {link.children.map((child) => (
                                            <li key={child.id}>
                                                <SheetClose asChild>
                                                    <SmartLink
                                                        href={child.url}
                                                        newTab={child.new_tab}
                                                        className="block py-1.5 text-ivory/70"
                                                    >
                                                        {child.label}
                                                    </SmartLink>
                                                </SheetClose>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </li>
                        ))}
                    </ul>
                    <div className="mt-8 flex flex-col gap-3 text-sm text-ivory/75">
                        {site.contact.phone && (
                            <a
                                href={`tel:${site.contact.phone.replace(/[^\d+]/g, '')}`}
                            >
                                {site.contact.phone}
                            </a>
                        )}
                        {site.contact.email && (
                            <a href={`mailto:${site.contact.email}`}>
                                {site.contact.email}
                            </a>
                        )}
                    </div>
                    {site.header.cta_label && site.header.cta_url && (
                        <SheetClose asChild>
                            <SmartLink
                                href={site.header.cta_url}
                                className={cn(
                                    siteButton({ variant: 'light' }),
                                    'mt-8 w-full',
                                )}
                            >
                                {site.header.cta_label}
                            </SmartLink>
                        </SheetClose>
                    )}
                </nav>
            </SheetContent>
        </Sheet>
    );
}
