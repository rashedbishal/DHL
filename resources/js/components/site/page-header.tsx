import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SiteBreadcrumbs } from './breadcrumbs';
import { RichHeading } from './rich-heading';

export function PageHeader({
    title,
    eyebrow,
    intro,
    breadcrumbs = [],
    children,
    className,
}: {
    title: string;
    eyebrow?: string | null;
    intro?: string | null;
    breadcrumbs?: { name: string; url: string }[];
    children?: ReactNode;
    className?: string;
}) {
    return (
        <header
            className={cn(
                'practice-page-header border-b border-line pt-10 pb-12 md:pt-14 md:pb-16',
                className,
            )}
        >
            <div className="container-site">
                <SiteBreadcrumbs items={breadcrumbs} className="mb-8" />
                <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                    <div className="max-w-3xl motion-safe:animate-fade-up">
                        {eyebrow && <p className="mb-4 eyebrow">{eyebrow}</p>}
                        <RichHeading
                            as="h1"
                            text={title}
                            className="text-5xl text-ink md:text-6xl lg:text-7xl"
                        />
                        {intro && (
                            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone">
                                {intro}
                            </p>
                        )}
                    </div>
                    {children}
                </div>
            </div>
        </header>
    );
}

export function EmptyState({
    title,
    body,
    children,
}: {
    title: string;
    body?: string;
    children?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center rounded-md border border-dashed border-ink/20 px-6 py-20 text-center">
            <p className="font-display text-3xl text-ink">{title}</p>
            {body && <p className="mt-3 max-w-md text-stone">{body}</p>}
            {children && <div className="mt-8">{children}</div>}
        </div>
    );
}
