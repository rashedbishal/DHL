import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { PaginationLink } from '@/types';

export function AdminPagination({ links }: { links: PaginationLink[] }) {
    if (links.length <= 3) {
        return null;
    }

    return (
        <nav
            aria-label="Pagination"
            className="flex flex-wrap justify-center gap-1"
        >
            {links.map((link, index) => {
                const label = link.label
                    .replace('&laquo; ', '« ')
                    .replace(' &raquo;', ' »');

                return link.url ? (
                    <Link
                        key={`${label}-${index}`}
                        href={link.url}
                        preserveScroll
                        preserveState
                        className={cn(
                            'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-3 text-sm',
                            link.active
                                ? 'bg-primary text-primary-foreground'
                                : 'hover:bg-muted',
                        )}
                    >
                        {label}
                    </Link>
                ) : (
                    <span
                        key={`${label}-${index}`}
                        className="inline-flex h-8 min-w-8 items-center justify-center px-3 text-sm text-muted-foreground"
                    >
                        {label}
                    </span>
                );
            })}
        </nav>
    );
}
