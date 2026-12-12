import { useEffect, useState } from 'react';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { RichHeading } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';

export type Slide = {
    id: number;
    title: string;
    description: string;
    image: MediaItem | null;
    url: string | null;
};

const INTERVAL = 6000;

/** The home banner: one headline over the CMS carousel slides. */
export function HeroCarousel({
    headline,
    slides,
}: {
    headline: string;
    slides: Slide[];
}) {
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const current = slides[active];

    useEffect(() => {
        const still = window.matchMedia?.(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        if (paused || still || slides.length < 2) {
            return;
        }

        const timer = window.setTimeout(
            () => setActive((index) => (index + 1) % slides.length),
            INTERVAL,
        );

        return () => window.clearTimeout(timer);
    }, [active, paused, slides.length]);

    return (
        <section
            aria-roledescription="carousel"
            aria-label="Featured"
            className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-ink text-paper"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div className="absolute inset-0 -z-10">
                {slides.map((slide, index) => (
                    <div
                        key={slide.id}
                        aria-hidden={index !== active}
                        className={cn(
                            'absolute inset-0 transition-opacity duration-1000',
                            index === active ? 'opacity-100' : 'opacity-0',
                        )}
                    >
                        <ResponsiveImage
                            media={slide.image}
                            alt=""
                            priority={index === 0}
                            sizes="100vw"
                            className="h-full w-full"
                        />
                    </div>
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
            </div>

            <div className="container-site pt-36 pb-24 md:pt-44 md:pb-16">
                <div className="max-w-4xl motion-safe:animate-fade-up">
                    <RichHeading
                        as="h1"
                        text={headline}
                        className="text-[2.9rem] text-paper sm:text-6xl lg:text-[5.4rem]"
                    />
                </div>

                {current && (
                    <div className="mt-12 flex flex-col gap-6 border-t border-paper/25 pt-6 md:flex-row md:items-end md:justify-between">
                        <div className="max-w-xl">
                            <p className="font-display text-2xl">
                                {current.title}
                            </p>
                            <p className="mt-2 text-paper/80">
                                {current.description}
                            </p>
                            {current.url && (
                                <SiteButton
                                    href={current.url}
                                    variant="outline-light"
                                    className="mt-5"
                                >
                                    View project
                                </SiteButton>
                            )}
                        </div>
                        <div className="flex gap-2">
                            {slides.map((slide, index) => (
                                <button
                                    key={slide.id}
                                    type="button"
                                    aria-label={`Show slide ${index + 1}: ${slide.title}`}
                                    aria-current={index === active}
                                    onClick={() => setActive(index)}
                                    className={cn(
                                        'h-1.5 rounded-full transition-all',
                                        index === active
                                            ? 'w-10 bg-paper'
                                            : 'w-5 bg-paper/40',
                                    )}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
