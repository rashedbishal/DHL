import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';

export function SiteBreadcrumbs({
    items,
    tone = 'dark',
    className,
}: {
    items: { name: string; url: string }[];
    tone?: 'dark' | 'light';
    className?: string;
}) {
    if (items.length < 2) {
        return null;
    }

    return (
        <nav aria-label="Breadcrumb" className={className}>
            <ol
                className={cn(
                    'flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tracking-wide',
                    tone === 'light' ? 'text-ivory/70' : 'text-stone',
                )}
            >
                {items.map((item, index) => {
                    const last = index === items.length - 1;

                    return (
                        <li key={item.url} className="flex items-center gap-2">
                            {last ? (
                                <span
                                    aria-current="page"
                                    className={cn(
                                        'line-clamp-1',
                                        tone === 'light'
                                            ? 'text-ivory'
                                            : 'text-ink',
                                    )}
                                >
                                    {item.name}
                                </span>
                            ) : (
                                <Link
                                    href={item.url}
                                    className="inline-block py-1.5 hover:underline"
                                >
                                    {item.name}
                                </Link>
                            )}
                            {!last && <span aria-hidden="true">/</span>}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
