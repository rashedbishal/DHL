import { useEffect } from 'react';

/**
 * Fades in `[data-reveal]` elements as they scroll into view. Elements already
 * on screen at hydration are never hidden, so SSR content stays visible and
 * there is no layout shift. Disabled when the user prefers reduced motion.
 */
export function useReveal(dependency?: unknown): void {
    useEffect(() => {
        if (
            typeof window === 'undefined' ||
            !('IntersectionObserver' in window) ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }

        const elements = Array.from(
            document.querySelectorAll<HTMLElement>(
                '[data-reveal]:not(.reveal-in)',
            ),
        ).filter(
            (element) =>
                element.getBoundingClientRect().top > window.innerHeight,
        );

        elements.forEach((element) => element.classList.add('reveal-pending'));

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('reveal-in');
                        entry.target.classList.remove('reveal-pending');
                        observer.unobserve(entry.target);
                    }
                });
            },
            { rootMargin: '0px 0px -8% 0px' },
        );

        elements.forEach((element) => observer.observe(element));

        return () => observer.disconnect();
    }, [dependency]);
}
