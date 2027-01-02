import { useEffect, useRef, useState } from 'react';
import type { Swiper } from 'swiper';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

/** One pace for every slider on the site. */
export const SLIDE_MS = 900;

/**
 * The behaviour every slider shares. It moves by itself while it is on screen,
 * and waits when the visitor pauses it, points at it, tabs into it, or asked
 * their device for less movement. Give the Swiper the Autoplay module.
 */
export function useSlider() {
    const frame = useRef<HTMLDivElement>(null);
    const [swiper, setSwiper] = useState<Swiper | null>(null);
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const still = useReducedMotion();

    useEffect(() => {
        const element = frame.current;
        if (!swiper || !element) return;

        let visible = false;
        let focused = false;
        const update = () => {
            if (swiper.destroyed) return;
            if (visible && !focused && !paused && !still)
                swiper.autoplay.start();
            else swiper.autoplay.stop();
        };
        const onFocus = (event: FocusEvent) => {
            focused =
                event.type === 'focusin' &&
                (event.target as Element).matches(':focus-visible');
            update();
        };
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
        });

        update();
        observer.observe(element);
        element.addEventListener('focusin', onFocus);
        element.addEventListener('focusout', onFocus);

        return () => {
            observer.disconnect();
            element.removeEventListener('focusin', onFocus);
            element.removeEventListener('focusout', onFocus);
        };
    }, [swiper, paused, still]);

    return {
        frame,
        swiper,
        index,
        paused,
        /** No automatic movement at all, so a pause button would do nothing. */
        still,
        toggle: () => setPaused((value) => !value),
        /** Spread on the Swiper. */
        props: {
            speed: still ? 0 : SLIDE_MS,
            grabCursor: true,
            // A short pull is enough to move on, even a slow one.
            longSwipesRatio: 0.15,
            onSwiper: setSwiper,
            onRealIndexChange: (instance: Swiper) =>
                setIndex(instance.realIndex),
        },
    };
}
