import { Play } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import { ResponsiveImage } from './responsive-image';

type Props = {
    title: string;
    /** 'upload' plays natively; any other value (youtube, vimeo) is a click-to-load embed. */
    source: string | null;
    url: string;
    mimeType?: string | null;
    poster?: MediaItem | null;
    externalPosterUrl?: string | null;
    className?: string;
};

/**
 * Click-to-load video: third-party players (and their scripts) only load after
 * the visitor presses play, keeping pages fast.
 */
export function VideoPlayer({
    title,
    source,
    url,
    mimeType,
    poster,
    externalPosterUrl,
    className,
}: Props) {
    const [active, setActive] = useState(false);

    if (source === 'upload') {
        return (
            <video
                controls
                preload="none"
                poster={poster?.url}
                className={cn(
                    'aspect-video w-full rounded-md bg-ink object-cover',
                    className,
                )}
                aria-label={title}
            >
                <source src={url} type={mimeType ?? undefined} />
            </video>
        );
    }

    if (active) {
        return (
            <iframe
                src={`${url}${url.includes('?') ? '&' : '?'}autoplay=1`}
                title={title}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className={cn(
                    'aspect-video w-full rounded-md bg-ink',
                    className,
                )}
            />
        );
    }

    return (
        <button
            type="button"
            onClick={() => setActive(true)}
            className={cn(
                'group relative block aspect-video w-full overflow-hidden rounded-md bg-ink text-left',
                className,
            )}
            aria-label={`Play video: ${title}`}
        >
            {poster ? (
                <ResponsiveImage
                    media={poster}
                    alt=""
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="absolute inset-0 h-full w-full"
                />
            ) : externalPosterUrl ? (
                <img
                    src={externalPosterUrl}
                    alt=""
                    loading="lazy"
                    width={480}
                    height={360}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            ) : null}
            <span className="absolute inset-0 bg-black/30 transition-colors group-hover:bg-black/40" />
            <span className="absolute top-1/2 left-1/2 inline-flex size-18 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-paper/95 text-ink transition-transform duration-300 group-hover:scale-105">
                <Play className="ml-1 size-6 fill-current" aria-hidden="true" />
            </span>
        </button>
    );
}
