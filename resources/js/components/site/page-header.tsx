import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import { SiteBreadcrumbs } from './breadcrumbs';
import { ResponsiveImage } from './responsive-image';
import { RichHeading } from './rich-heading';

/** The top of a page. With a picture, the title is written over it. */
export function PageHeader({
    title,
    eyebrow,
    intro,
    breadcrumbs = [],
    media,
    children,
    className,
}: {
    title: string;
    eyebrow?: string | null;
    intro?: string | null;
    breadcrumbs?: { name: string; url: string }[];
    media?: MediaItem | null;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <header
            className={cn(
                'practice-page-header',
                media && 'practice-page-hero theme-dark',
                className,
            )}
        >
            {media && (
                <>
                    <div className="practice-parallax">
                        <ResponsiveImage
                            media={media}
                            alt=""
                            priority
                            className="h-full w-full"
                        />
                    </div>
                    <div className="practice-shade" />
                </>
            )}
            <div className="container-site">
                <div className="practice-page-header-top">
                    <SiteBreadcrumbs items={breadcrumbs} />
                    {eyebrow && (
                        <p className="practice-page-header-label">{eyebrow}</p>
                    )}
                </div>
                <div className="mt-8 flex flex-col gap-8 md:mt-10 md:flex-row md:items-end md:justify-between">
                    <div className="max-w-6xl motion-safe:animate-fade-up">
                        <RichHeading
                            as="h1"
                            text={title}
                            className="practice-page-title text-ink"
                        />
                        {intro && (
                            <p className="mt-6 max-w-xl text-base leading-relaxed text-stone md:text-lg">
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
        <div className="flex flex-col items-center border border-dashed border-ivory/25 px-6 py-14 text-center">
            <p className="font-display text-3xl text-ink">{title}</p>
            {body && <p className="mt-3 max-w-md text-stone">{body}</p>}
            {children && <div className="mt-8">{children}</div>}
        </div>
    );
}
