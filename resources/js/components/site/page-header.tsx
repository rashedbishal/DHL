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
                <div className="practice-page-header-top">
                    <SiteBreadcrumbs items={breadcrumbs} />
                    {eyebrow && (
                        <p className="practice-page-header-label">{eyebrow}</p>
                    )}
                </div>
                <div className="mt-10 flex flex-col gap-8 md:mt-16 md:flex-row md:items-end md:justify-between">
                    <div className="max-w-6xl motion-safe:animate-fade-up">
                        <RichHeading
                            as="h1"
                            text={title}
                            className="practice-page-title text-ink"
                        />
                        {intro && (
                            <p className="mt-8 max-w-xl text-base leading-relaxed text-stone">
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
        <div className="flex flex-col items-center border border-dashed border-ivory/25 px-6 py-20 text-center">
            <p className="font-display text-3xl text-ink">{title}</p>
            {body && <p className="mt-3 max-w-md text-stone">{body}</p>}
            {children && <div className="mt-8">{children}</div>}
        </div>
    );
}
