import { lazy, Suspense, useState } from 'react';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { SectionIntro } from '@/components/site/rich-heading';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

// Only fetched when a visitor opens a picture.
const Lightbox = lazy(() => import('./lightbox'));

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
        <section className="section-space">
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

    return (
        <>
            <ul
                className={cn(
                    isPhotos
                        ? 'grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4'
                        : 'practice-photo-wall',
                    className,
                )}
            >
                {images.map((image, imageIndex) => (
                    <li
                        key={`${image.id}-${imageIndex}`}
                        style={
                            isPhotos
                                ? undefined
                                : ({
                                      '--shape':
                                          (image.width ?? 3) /
                                          (image.height ?? 2),
                                  } as React.CSSProperties)
                        }
                    >
                        <button
                            type="button"
                            onClick={() => setIndex(imageIndex)}
                            className="group block h-full w-full cursor-pointer overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
                            aria-label={`Open image ${imageIndex + 1} of ${images.length}${image.alt ? `: ${image.alt}` : ''}`}
                        >
                            <ResponsiveImage
                                media={image}
                                sizes="(min-width: 768px) 25vw, 50vw"
                                className={cn(
                                    'w-full',
                                    isPhotos ? 'aspect-photo' : 'h-full',
                                )}
                                imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
                            />
                        </button>
                    </li>
                ))}
            </ul>

            <Dialog
                open={index !== null}
                onOpenChange={(open) => !open && setIndex(null)}
            >
                <DialogContent className="theme-dark max-w-[min(96vw,1400px)] border-none bg-transparent p-0 shadow-none sm:max-w-[min(96vw,1400px)] [&>button]:hidden">
                    <DialogTitle className="sr-only">Pictures</DialogTitle>
                    {index !== null && (
                        <Suspense fallback={null}>
                            <Lightbox images={images} start={index} />
                        </Suspense>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
