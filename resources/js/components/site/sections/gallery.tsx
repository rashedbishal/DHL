import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { SectionIntro } from '@/components/site/rich-heading';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    items: MediaItem[];
};

export function GallerySection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="py-20 md:py-28">
            <div className="container-site">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    subheading={data.subheading}
                    as={headingAs}
                    className="mb-12"
                />
                <ImageGallery images={data.items} />
            </div>
        </section>
    );
}

export function ImageGallery({
    images,
    className,
    isPhotos = false,
}: {
    images: MediaItem[];
    className?: string;
    /** Building photos: equal tiles in the shape of the client's photos. */
    isPhotos?: boolean;
}) {
    const [index, setIndex] = useState<number | null>(null);
    const current = index !== null ? images[index] : null;
    const step = (delta: number) =>
        setIndex((value) =>
            value === null
                ? null
                : (value + delta + images.length) % images.length,
        );

    return (
        <>
            <ul
                className={cn(
                    'grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4',
                    className,
                )}
            >
                {images.map((image, imageIndex) => (
                    <li
                        key={`${image.id}-${imageIndex}`}
                        className={cn(
                            !isPhotos &&
                                imageIndex % 5 === 0 &&
                                'col-span-2 row-span-2',
                        )}
                    >
                        <button
                            type="button"
                            onClick={() => setIndex(imageIndex)}
                            className="group block h-full w-full overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
                            aria-label={`Open image ${imageIndex + 1} of ${images.length}${image.alt ? `: ${image.alt}` : ''}`}
                        >
                            <ResponsiveImage
                                media={image}
                                sizes={
                                    !isPhotos && imageIndex % 5 === 0
                                        ? '(min-width: 768px) 50vw, 100vw'
                                        : '(min-width: 768px) 25vw, 50vw'
                                }
                                className={cn(
                                    'w-full',
                                    isPhotos
                                        ? 'aspect-photo'
                                        : 'aspect-square h-full',
                                )}
                                imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
                            />
                        </button>
                    </li>
                ))}
            </ul>

            <Dialog
                open={current !== null}
                onOpenChange={(open) => !open && setIndex(null)}
            >
                <DialogContent
                    className="max-w-[min(96vw,1400px)] border-none bg-transparent p-0 shadow-none [&>button]:hidden"
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowRight') step(1);
                        if (event.key === 'ArrowLeft') step(-1);
                    }}
                >
                    <DialogTitle className="sr-only">
                        {current?.alt || `Image ${(index ?? 0) + 1}`}
                    </DialogTitle>
                    {current && (
                        <figure className="relative">
                            <img
                                src={current.url}
                                srcSet={current.srcset ?? undefined}
                                sizes="96vw"
                                alt={current.alt}
                                width={current.width ?? undefined}
                                height={current.height ?? undefined}
                                className="max-h-[86vh] w-full rounded-md object-contain"
                            />
                            {(current.caption || current.alt) && (
                                <figcaption className="mt-3 text-center text-sm text-ivory/80">
                                    {current.caption || current.alt}
                                </figcaption>
                            )}
                        </figure>
                    )}
                    <div className="mt-2 flex items-center justify-center gap-3 text-ivory">
                        <button
                            type="button"
                            onClick={() => step(-1)}
                            className="inline-flex size-11 items-center justify-center rounded-full bg-ivory/10 hover:bg-ivory/20"
                            aria-label="Previous image"
                        >
                            <ChevronLeft className="size-5" />
                        </button>
                        <span className="text-sm tabular-nums">
                            {(index ?? 0) + 1} / {images.length}
                        </span>
                        <button
                            type="button"
                            onClick={() => step(1)}
                            className="inline-flex size-11 items-center justify-center rounded-full bg-ivory/10 hover:bg-ivory/20"
                            aria-label="Next image"
                        >
                            <ChevronRight className="size-5" />
                        </button>
                        <DialogClose
                            className="ml-4 inline-flex size-11 items-center justify-center rounded-full bg-ivory/10 hover:bg-ivory/20"
                            aria-label="Close gallery"
                        >
                            <X className="size-5" />
                        </DialogClose>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
