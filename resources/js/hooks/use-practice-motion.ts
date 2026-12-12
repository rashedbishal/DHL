import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect } from 'react';
import type { RefObject } from 'react';

gsap.registerPlugin(ScrollTrigger);

/**
 * Parallax drift, as a percentage of the image's own height. The image frames
 * in app.css are oversized by 20% of the frame height top and bottom
 * (20 / 140 of the image), so this travel never exposes an edge.
 */
const PARALLAX_TRAVEL = 14.29;

/** How long an image takes to wipe into view. */
const IMAGE_REVEAL_SECONDS = 2.4;

/**
 * The practice theme's motion: smooth scrolling, scroll progress, reveals,
 * image clip reveals, parallax and counters. Elements opt in through their
 * `practice-*` classes, so any public page can use it. Pass something that
 * changes per page (the URL) as `dependency` to re-scan after navigation.
 */
export function usePracticeMotion(
    root: RefObject<HTMLElement | null>,
    dependency?: unknown,
): void {
    useEffect(() => {
        if (typeof window === 'undefined' || !root.current) return;
        const lenis = new Lenis({
            duration: 1.15,
            smoothWheel: true,
            syncTouch: false,
            lerp: 0.08,
        });
        const onScroll = () => {
            ScrollTrigger.update();
            const max =
                document.documentElement.scrollHeight - window.innerHeight;
            const progress = document.querySelector<HTMLElement>(
                '.practice-progress span',
            );
            if (progress)
                progress.style.width = `${max ? (window.scrollY / max) * 100 : 0}%`;
        };
        lenis.on('scroll', onScroll);
        const raf = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(raf);
        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        const context = gsap.context(() => {
            if (reducedMotion) return;
            gsap.fromTo(
                '.practice-hero-reveal > *',
                { y: 35, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 1.2,
                    stagger: 0.12,
                    ease: 'power3.out',
                    delay: 0.25,
                },
            );
            gsap.utils
                .toArray<HTMLElement>('.practice-reveal')
                .forEach((element) =>
                    gsap.fromTo(
                        element,
                        { y: 34, opacity: 0 },
                        {
                            y: 0,
                            opacity: 1,
                            duration: 1.05,
                            ease: 'power3.out',
                            immediateRender: false,
                            scrollTrigger: {
                                trigger: element,
                                start: 'top 74%',
                                toggleActions: 'play none none none',
                                once: true,
                            },
                        },
                    ),
                );
            gsap.utils
                .toArray<HTMLElement>('.practice-vision-expand')
                .forEach((frame) =>
                    gsap.fromTo(
                        frame,
                        { clipPath: 'inset(0 8% 0 8% round 0px)' },
                        {
                            clipPath: 'inset(0 0% 0 0% round 0px)',
                            ease: 'none',
                            immediateRender: false,
                            scrollTrigger: {
                                trigger: frame,
                                start: 'top 90%',
                                end: 'top 20%',
                                scrub: true,
                            },
                        },
                    ),
                );
            gsap.utils
                .toArray<HTMLElement>('.practice-image-reveal')
                .forEach((frame) => {
                    // A slow wipe up, while the photo behind it settles from a
                    // push-in so the image seems to rise into place.
                    const photo = frame.querySelector<HTMLElement>('img');
                    if (photo) gsap.set(photo, { scale: 1.3 });
                    const timeline = gsap.timeline({
                        scrollTrigger: {
                            trigger: frame,
                            start: 'top 80%',
                            once: true,
                        },
                    });
                    timeline.fromTo(
                        frame,
                        { clipPath: 'inset(100% 0 0 0)' },
                        {
                            clipPath: 'inset(0% 0 0 0)',
                            duration: IMAGE_REVEAL_SECONDS,
                            ease: 'expo.inOut',
                            immediateRender: false,
                        },
                        0,
                    );
                    if (photo)
                        timeline.to(
                            photo,
                            {
                                scale: 1,
                                duration: IMAGE_REVEAL_SECONDS + 0.6,
                                ease: 'power3.out',
                            },
                            0,
                        );
                });
            gsap.utils
                .toArray<HTMLElement>(
                    '.practice-parallax, .practice-vision-stage .practice-media',
                )
                .forEach((image) => {
                    // The hero is already on screen at scroll 0, so it starts
                    // centred and only travels up; other images travel both
                    // ways around their centre while their section crosses.
                    const inHero = Boolean(image.closest('.practice-hero'));
                    gsap.fromTo(
                        image,
                        { yPercent: inHero ? 0 : PARALLAX_TRAVEL },
                        {
                            yPercent: -PARALLAX_TRAVEL,
                            ease: 'none',
                            scrollTrigger: {
                                trigger: image.closest('section, header'),
                                start: inHero ? 'top top' : 'top bottom',
                                end: 'bottom top',
                                scrub: true,
                                invalidateOnRefresh: true,
                            },
                        },
                    );
                });
            gsap.utils
                .toArray<HTMLElement>('.practice-count')
                .forEach((counter) => {
                    const target = Number(counter.dataset.target);
                    if (!Number.isFinite(target)) return;
                    const state = { value: 0 };
                    gsap.to(state, {
                        value: target,
                        duration: 1.8,
                        snap: { value: 1 },
                        scrollTrigger: {
                            trigger: counter,
                            start: 'top 72%',
                            once: true,
                        },
                        onUpdate: () => {
                            counter.textContent = String(
                                Math.round(state.value),
                            );
                        },
                    });
                });
        }, root);
        return () => {
            context.revert();
            lenis.off('scroll', onScroll);
            gsap.ticker.remove(raf);
            lenis.destroy();
        };
    }, [root, dependency]);
}
