import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { SiteData } from '@/types';

export function SiteLogo({
    site,
    inverse = false,
    className,
}: {
    site: SiteData;
    inverse?: boolean;
    className?: string;
}) {
    const logo = inverse ? (site.logo_inverse ?? site.logo) : site.logo;

    return (
        <Link
            href="/"
            className={cn('inline-flex items-center', className)}
            aria-label={`${site.name} — home`}
        >
            {logo ? (
                <img
                    src={logo.url}
                    alt={site.name}
                    width={logo.width ?? undefined}
                    height={logo.height ?? undefined}
                    className="h-9 w-auto max-w-36 object-contain object-left md:h-10"
                />
            ) : (
                <span
                    className={cn(
                        'font-display text-[1.65rem] leading-none tracking-tight',
                        inverse ? 'text-ivory' : 'text-ink',
                    )}
                >
                    {site.name}
                </span>
            )}
        </Link>
    );
}
