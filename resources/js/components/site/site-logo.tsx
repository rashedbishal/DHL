import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { SiteData } from '@/types';

/** The company logo in its own colours. It always gets white behind it. */
export function LogoMark({ site }: { site: SiteData }) {
    return site.logo ? (
        <img
            src={site.logo.url}
            alt={site.name}
            width={site.logo.width ?? undefined}
            height={site.logo.height ?? undefined}
            className="h-12 w-auto max-w-32 rounded-sm bg-white object-contain object-left p-0.5 md:h-14"
        />
    ) : (
        <span className="font-display text-[1.65rem] leading-none tracking-tight">
            {site.name}
        </span>
    );
}

export function SiteLogo({
    site,
    className,
}: {
    site: SiteData;
    className?: string;
}) {
    return (
        <Link
            href="/"
            className={cn('inline-flex items-center', className)}
            aria-label={`${site.name} — home`}
        >
            <LogoMark site={site} />
        </Link>
    );
}
