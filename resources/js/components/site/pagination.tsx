import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { PaginationLink } from '@/types';

/**
 * Crawlable pagination: every page is a real <a href> link.
 */
export function SitePagination({
    links,
    className,
}: {
    links: PaginationLink[];
    className?: string;
}) {
    if (links.length <= 3) {
        return null;
    }

    return (
        <nav
            aria-label="Pagination"
            className={cn('flex justify-center', className)}
        >
            <ul className="flex flex-wrap items-center gap-1.5">
                {links.map((link, index) => {
                    const label = link.label
                        .replace('&laquo; ', '')
                        .replace(' &raquo;', '');
                    const isEdge = index === 0 || index === links.length - 1;

                    return (
                        <li key={`${link.label}-${index}`}>
                            {link.url ? (
                                <Link
                                    href={link.url}
                                    preserveScroll={false}
                                    aria-current={
                                        link.active ? 'page' : undefined
                                    }
                                    rel={
                                        index === 0
                                            ? 'prev'
                                            : index === links.length - 1
                                              ? 'next'
                                              : undefined
                                    }
                                    className={cn(
                                        'inline-flex h-11 min-w-11 items-center justify-center rounded-full px-4 text-sm transition-colors',
                                        link.active
                                            ? 'bg-ink text-paper'
                                            : 'text-ink hover:bg-ink/5',
                                        isEdge && 'tracking-wide',
                                    )}
                                >
                                    {label}
                                </Link>
                            ) : (
                                <span className="inline-flex h-11 min-w-11 items-center justify-center px-3 text-sm text-stone/60">
                                    {label}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
