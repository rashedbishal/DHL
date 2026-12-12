import type { ReactNode } from 'react';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { SmartLink } from '@/components/site/smart-link';
import type { MediaItem } from '@/types';

export function Label({
    number,
    children,
    className = '',
}: {
    number: string;
    children: string;
    className?: string;
}) {
    return (
        <div className={`practice-label ${className}`}>
            <span>{number}</span>
            <span>{children}</span>
        </div>
    );
}

export function Display({
    children,
    className = '',
}: {
    children: ReactNode;
    className?: string;
}) {
    return <h2 className={`practice-display ${className}`}>{children}</h2>;
}

export function Pill({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) {
    return (
        <SmartLink href={href} className="practice-pill">
            {children}
            <span>↗</span>
        </SmartLink>
    );
}

/** A full-width photo band whose image drifts as the page scrolls. */
export function ParallaxBand({
    media,
    alt,
}: {
    media: MediaItem | null;
    alt?: string;
}) {
    if (!media) return null;

    return (
        <section className="practice-band">
            <div className="practice-parallax">
                <ResponsiveImage
                    media={media}
                    alt={alt ?? ''}
                    priority
                    sizes="100vw"
                    className="h-full w-full"
                />
            </div>
        </section>
    );
}
