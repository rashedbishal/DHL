import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y, Keyboard } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { DialogClose } from '@/components/ui/dialog';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { SLIDE_MS } from '@/hooks/use-slider';
import type { MediaItem } from '@/types';

const button =
    'inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-ivory/10 hover:bg-ivory/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory';

/** One picture at a time, whole: swipe, drag, arrow keys or the buttons. */
export default function Lightbox({
    images,
    start,
}: {
    images: MediaItem[];
    start: number;
}) {
    const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
    const [index, setIndex] = useState(start);
    const still = useReducedMotion();

    return (
        <div className="min-w-0">
            <Swiper
                modules={[A11y, Keyboard]}
                initialSlide={start}
                speed={still ? 0 : SLIDE_MS / 2}
                spaceBetween={24}
                longSwipesRatio={0.15}
                grabCursor
                rewind
                keyboard
                onSwiper={setSwiper}
                onSlideChange={(instance) => setIndex(instance.activeIndex)}
            >
                {images.map((image, position) => (
                    <SwiperSlide key={`${image.id}-${position}`}>
                        <figure>
                            <img
                                src={image.url}
                                srcSet={image.srcset ?? undefined}
                                sizes="96vw"
                                alt={image.alt}
                                width={image.width ?? undefined}
                                height={image.height ?? undefined}
                                loading={
                                    Math.abs(position - start) < 2
                                        ? 'eager'
                                        : 'lazy'
                                }
                                draggable={false}
                                className="h-[78svh] w-full object-contain"
                            />
                            {(image.caption || image.alt) && (
                                <figcaption className="mt-3 text-center text-sm text-ivory/80">
                                    {image.caption || image.alt}
                                </figcaption>
                            )}
                        </figure>
                    </SwiperSlide>
                ))}
            </Swiper>
            <div className="mt-2 flex items-center justify-center gap-3 text-ivory">
                {images.length > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={() => swiper?.slidePrev()}
                            className={button}
                            aria-label="Previous image"
                        >
                            <ChevronLeft className="size-5" />
                        </button>
                        <span className="text-sm tabular-nums">
                            {index + 1} / {images.length}
                        </span>
                        <button
                            type="button"
                            onClick={() => swiper?.slideNext()}
                            className={button}
                            aria-label="Next image"
                        >
                            <ChevronRight className="size-5" />
                        </button>
                    </>
                )}
                <DialogClose className={button} aria-label="Close gallery">
                    <X className="size-5" />
                </DialogClose>
            </div>
        </div>
    );
}
