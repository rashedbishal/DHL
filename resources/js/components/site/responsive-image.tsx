import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';

type Props = {
    media: MediaItem | null | undefined;
    sizes?: string;
    priority?: boolean;
    alt?: string;
    className?: string;
    imgClassName?: string;
    placeholderLabel?: string;
};

/**
 * Optimised image: WebP srcset from the media library, intrinsic width/height
 * to prevent layout shift, lazy by default and high priority for the LCP image.
 */
export function ResponsiveImage({
    media,
    sizes = '100vw',
    priority = false,
    alt,
    className,
    imgClassName,
    placeholderLabel,
}: Props) {
    if (!media) {
        return (
            <div
                className={cn(
                    'relative flex items-center justify-center overflow-hidden bg-[linear-gradient(135deg,color-mix(in_oklab,var(--color-sand)_80%,var(--color-ink))_0%,var(--color-sand)_60%)]',
                    className,
                )}
                role={placeholderLabel ? 'img' : undefined}
                aria-label={placeholderLabel}
            >
                <span
                    aria-hidden="true"
                    className="font-display text-4xl text-ink/15 italic"
                >
                    {placeholderLabel?.charAt(0) ?? ''}
                </span>
            </div>
        );
    }

    return (
        <div className={cn('relative overflow-hidden', className)}>
            <img
                src={media.url}
                srcSet={media.srcset ?? undefined}
                sizes={media.srcset ? sizes : undefined}
                width={media.width ?? undefined}
                height={media.height ?? undefined}
                alt={alt ?? media.alt}
                loading={priority ? 'eager' : 'lazy'}
                decoding={priority ? 'sync' : 'async'}
                fetchPriority={priority ? 'high' : 'auto'}
                className={cn('h-full w-full object-cover', imgClassName)}
            />
        </div>
    );
}
