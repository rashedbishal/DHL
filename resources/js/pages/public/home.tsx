import { router, usePage } from '@inertiajs/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useEffect, useRef, useState } from 'react';
import { SmartLink } from '@/components/site/smart-link';
import type { Slide } from '@/components/site/hero-carousel';
import type { MediaItem, ProjectCard, SiteData } from '@/types';
import heroReference from '@/assets/practice/hero-exterior.png';
import livingReference from '@/assets/practice/living-room.png';
import wellnessReference from '@/assets/practice/wellness.png';
import interiorReference from '@/assets/practice/interior-composite.png';

gsap.registerPlugin(ScrollTrigger);

/**
 * Parallax drift, as a percentage of the image's own height. The image frames
 * in app.css are oversized by 20% of the frame height top and bottom
 * (20 / 140 of the image), so this travel never exposes an edge.
 */
const PARALLAX_TRAVEL = 14.29;
const HERO_INTERVAL_MS = 6000;

type SearchData = {
    locations: { id: number; name: string }[];
    types: { key: string; name: string }[];
    stats: { value: string; label: string }[];
};
type Props = {
    headline: string;
    slides: Slide[];
    search: SearchData;
    featured: ProjectCard[];
    about: {
        heading?: string;
        intro?: string;
        services?: { title: string; description: string }[];
        why_heading?: string;
        why_text?: string;
        features?: { stat: string; title: string; description: string }[];
        cta_heading?: string;
        cta_text?: string;
    };
    stats: { value: string; label: string }[];
    testimonials: {
        id: number;
        quote: string;
        author_name: string;
        author_title: string | null;
        photo: MediaItem | null;
    }[];
};

function Label({ number, children }: { number: string; children: string }) {
    return (
        <div className="practice-label">
            <span>{number}</span>
            <span>{children}</span>
        </div>
    );
}
function Display({
    children,
    className = '',
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return <h2 className={`practice-display ${className}`}>{children}</h2>;
}
function Pill({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <SmartLink href={href} className="practice-pill">
            {children}
            <span>↗</span>
        </SmartLink>
    );
}
function Image({
    media,
    fallback,
    alt,
    className = '',
}: {
    media?: MediaItem | null;
    fallback: string;
    alt: string;
    className?: string;
}) {
    return (
        <div className={`practice-media ${className}`}>
            <img src={media?.url ?? fallback} alt={media?.alt ?? alt} />
        </div>
    );
}

function useCarouselMetrics(
    viewportRef: React.RefObject<HTMLDivElement | null>,
) {
    const [metrics, setMetrics] = useState({ visible: 3, step: 0 });

    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        const update = () => {
            const visible = window.innerWidth < 800 ? 1 : 3;
            const gap = window.innerWidth < 800 ? 0 : 16;
            const cardWidth =
                (viewport.clientWidth - gap * (visible - 1)) / visible;
            setMetrics({ visible, step: cardWidth + gap });
        };

        update();
        const observer = new ResizeObserver(update);
        observer.observe(viewport);
        return () => observer.disconnect();
    }, [viewportRef]);

    return metrics;
}

function Hero({ headline, slides }: { headline: string; slides: Slide[] }) {
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const heroRef = useRef<HTMLElement>(null);
    const current = slides[active];
    const practiceImages = [
        heroReference,
        livingReference,
        wellnessReference,
        interiorReference,
    ];
    useEffect(() => {
        if (
            !heroRef.current ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        )
            return;
        const images = heroRef.current.querySelectorAll<HTMLElement>(
            '.practice-hero-image',
        );
        const activeImage = heroRef.current.querySelector<HTMLElement>(
            '.practice-hero-image.is-active',
        );
        if (!activeImage) return;
        gsap.killTweensOf(images, 'opacity,scale');
        gsap.set(images, { clearProps: 'opacity,scale' });
        gsap.set(images, { opacity: 0, scale: 1.04 });
        const tween = gsap.to(activeImage, {
            opacity: 1,
            scale: 1.02,
            duration: 1.4,
            ease: 'power3.out',
        });
        return () => {
            tween.kill();
            gsap.killTweensOf(images, 'opacity,scale');
            gsap.set(images, { clearProps: 'opacity,scale' });
        };
    }, [active]);
    return (
        <section
            ref={heroRef}
            className="practice-hero practice-dark"
            onPointerEnter={(event) => setPaused(event.pointerType === 'mouse')}
            onPointerLeave={() => setPaused(false)}
        >
            <div className="practice-hero-images" aria-hidden="true">
                {practiceImages.map((image, index) => (
                    <div
                        className={`practice-hero-image practice-parallax ${index === active % practiceImages.length ? 'is-active' : ''}`}
                        key={image}
                        style={{ backgroundImage: `url(${image})` }}
                    />
                ))}
            </div>
            <div className="practice-shade" />
            <div className="practice-hero-copy practice-hero-reveal">
                <p>
                    Places for <em>modern</em> living
                </p>
                <h1>{headline || 'Homes built to last'}</h1>
                <div>
                    <span>
                        {current?.description ??
                            'Thoughtfully designed residences'}
                    </span>
                    <span>Properties / Bangladesh</span>
                </div>
            </div>
            <div className="practice-hero-bottom">
                <span className="practice-scroll-line" />
                Scroll to explore
            </div>
            {slides.length > 1 && (
                <div
                    className="practice-hero-dots"
                    data-paused={paused}
                    style={
                        {
                            '--hero-interval': `${HERO_INTERVAL_MS}ms`,
                        } as React.CSSProperties
                    }
                >
                    {slides.map((slide, index) => (
                        <button
                            key={slide.id}
                            type="button"
                            aria-label={`Show ${slide.title}`}
                            aria-current={active === index}
                            onClick={() => setActive(index)}
                        >
                            <i
                                className={index < active ? 'is-done' : ''}
                                onAnimationEnd={() => {
                                    if (index === active)
                                        setActive(
                                            (value) =>
                                                (value + 1) % slides.length,
                                        );
                                }}
                            />
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
}

function ProjectsSlider({ projects }: { projects: ProjectCard[] }) {
    const [active, setActive] = useState(0);
    const pointerStart = useRef<number | null>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const { visible, step } = useCarouselMetrics(viewportRef);
    const projectImages = [
        interiorReference,
        livingReference,
        wellnessReference,
        heroReference,
    ];
    useEffect(() => {
        if (projects.length < 2) return;
        const timer = window.setInterval(
            () =>
                setActive((value) => {
                    const max = Math.max(0, projects.length - visible);
                    return value >= max ? 0 : value + 1;
                }),
            5500,
        );
        return () => window.clearInterval(timer);
    }, [projects.length, visible]);
    useEffect(() => {
        setActive((value) =>
            Math.min(value, Math.max(0, projects.length - visible)),
        );
    }, [projects.length, visible]);
    const move = (direction: number) =>
        setActive((value) => {
            const max = Math.max(0, projects.length - visible);
            return Math.min(Math.max(value + direction, 0), max);
        });
    const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
        if (pointerStart.current === null) return;
        const delta = event.clientX - pointerStart.current;
        if (Math.abs(delta) > 45) move(delta < 0 ? 1 : -1);
        pointerStart.current = null;
    };
    if (!projects.length) return null;
    return (
        <div
            className="practice-project-slider"
            onPointerDown={(event) => {
                pointerStart.current = event.clientX;
                event.currentTarget.setPointerCapture?.(event.pointerId);
            }}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
                pointerStart.current = null;
            }}
        >
            <div className="practice-project-viewport" ref={viewportRef}>
                <div
                    className="practice-project-track"
                    style={{
                        transform: `translate3d(${-active * step}px, 0, 0)`,
                    }}
                >
                    {projects.map((item, index) => (
                        <article
                            className={`practice-project-slide ${index === active + 1 ? 'is-center' : 'is-side'}`}
                            key={item.id}
                        >
                            <div className="practice-project-image">
                                <img
                                    src={
                                        projectImages[
                                            index % projectImages.length
                                        ]
                                    }
                                    alt={item.title}
                                />
                            </div>
                            <div className="practice-project-info">
                                <span>{item.status.label}</span>
                                <h3>{item.title}</h3>
                                <p>
                                    {item.address ||
                                        item.location ||
                                        'Explore this residence'}
                                </p>
                                <SmartLink
                                    href={item.url}
                                    className="practice-pill"
                                >
                                    View project <span>↗</span>
                                </SmartLink>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
            <div className="practice-project-controls">
                <button
                    type="button"
                    onClick={() => move(-1)}
                    aria-label="Previous project"
                >
                    ←
                </button>
                <span className="practice-project-progress">
                    <i
                        style={{
                            transform: `scaleX(${(active + 1) / projects.length})`,
                        }}
                    />
                </span>
                <span>
                    {String(active + 1).padStart(2, '0')} /{' '}
                    {String(
                        Math.max(1, projects.length - visible + 1),
                    ).padStart(2, '0')}
                </span>
                <button
                    type="button"
                    onClick={() => move(1)}
                    aria-label="Next project"
                >
                    →
                </button>
            </div>
        </div>
    );
}

const TESTIMONIAL_INTERVAL_MS = 6500;
/** Cards rendered either side of the centre; the outer ones sit hidden. */
const TESTIMONIAL_REACH = 3;

function TestimonialsSlider({
    testimonials,
}: {
    testimonials: Props['testimonials'];
}) {
    // `position` only ever counts up or down; the card at the centre is
    // testimonials[position mod n]. That keeps the loop endless, because the
    // card leaving on one side is a fresh element re-entering on the other.
    const [position, setPosition] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = testimonials.length;
    const loops = count >= 3;

    useEffect(() => {
        if (
            !loops ||
            paused ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        )
            return;
        const timer = window.setTimeout(
            () => setPosition((value) => value + 1),
            TESTIMONIAL_INTERVAL_MS,
        );
        return () => window.clearTimeout(timer);
    }, [loops, paused, position]);

    if (!count) return null;

    const card = (testimonial: Props['testimonials'][number]) => (
        <>
            <blockquote>“{testimonial.quote}”</blockquote>
            <figcaption>
                <strong>{testimonial.author_name}</strong>
                {testimonial.author_title && (
                    <span>{testimonial.author_title}</span>
                )}
            </figcaption>
        </>
    );
    const center = ((position % count) + count) % count;

    return (
        <section
            className="practice-testimonial"
            onPointerEnter={(event) => setPaused(event.pointerType === 'mouse')}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div className="practice-shell">
                <p className="practice-eyebrow">What our clients say</p>
                {loops ? (
                    <div className="practice-testimonial-viewport">
                        <div className="practice-testimonial-track">
                            {Array.from(
                                { length: TESTIMONIAL_REACH * 2 + 1 },
                                (_, slot) => {
                                    const offset = slot - TESTIMONIAL_REACH;
                                    const index = position + offset;
                                    const testimonial =
                                        testimonials[
                                            ((index % count) + count) % count
                                        ];
                                    return (
                                        <figure
                                            className="practice-testimonial-card"
                                            key={index}
                                            data-offset={Math.min(
                                                Math.abs(offset),
                                                2,
                                            )}
                                            aria-hidden={offset !== 0}
                                            style={
                                                {
                                                    '--offset': offset,
                                                } as React.CSSProperties
                                            }
                                        >
                                            {card(testimonial)}
                                        </figure>
                                    );
                                },
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="practice-testimonial-static">
                        {testimonials.map((testimonial) => (
                            <figure
                                className="practice-testimonial-card"
                                key={testimonial.id}
                            >
                                {card(testimonial)}
                            </figure>
                        ))}
                    </div>
                )}
                {loops && (
                    <div className="practice-testimonial-controls">
                        <button
                            type="button"
                            onClick={() => setPosition((value) => value - 1)}
                            aria-label="Previous testimonial"
                        >
                            ←
                        </button>
                        <span>
                            {String(center + 1).padStart(2, '0')} /{' '}
                            {String(count).padStart(2, '0')}
                        </span>
                        <button
                            type="button"
                            onClick={() => setPosition((value) => value + 1)}
                            aria-label="Next testimonial"
                        >
                            →
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}

function Search({ search }: { search: SearchData }) {
    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const typeValue = form.get('type');
        const locationValue = form.get('location');
        const type = typeof typeValue === 'string' ? typeValue : '';
        const location = typeof locationValue === 'string' ? locationValue : '';
        router.get(
            type ? `/${type}` : '/properties',
            location ? { location } : {},
        );
    }
    return (
        <section className="practice-search">
            <div className="practice-shell">
                <Label number="02">Find your next place</Label>
                <form onSubmit={submit}>
                    <label>
                        <span>Location</span>
                        <select name="location">
                            <option value="">Any location</option>
                            {search.locations.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        <span>Project type</span>
                        <select name="type">
                            <option value="">Any type</option>
                            {search.types.map((item) => (
                                <option key={item.key} value={item.key}>
                                    {item.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <button type="submit">
                        Search <span>↗</span>
                    </button>
                </form>
            </div>
        </section>
    );
}

export default function Home({
    headline,
    slides,
    search,
    featured,
    about,
    stats,
    testimonials,
}: Props) {
    const root = useRef<HTMLDivElement>(null);
    const [introActive, setIntroActive] = useState(true);
    const { site } = usePage<{ site: SiteData }>().props;
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setIntroActive(false);
            return;
        }

        if (window.sessionStorage.getItem('practice-home-intro-seen')) {
            setIntroActive(false);
            return;
        }

        const timer = window.setTimeout(() => {
            window.sessionStorage.setItem('practice-home-intro-seen', '1');
            setIntroActive(false);
        }, 1800);

        return () => window.clearTimeout(timer);
    }, []);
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
                .forEach((frame) =>
                    gsap.fromTo(
                        frame,
                        { clipPath: 'inset(100% 0 0 0)' },
                        {
                            clipPath: 'inset(0% 0 0 0)',
                            duration: 1.35,
                            ease: 'power4.inOut',
                            immediateRender: false,
                            scrollTrigger: {
                                trigger: frame,
                                start: 'top 74%',
                                toggleActions: 'play none none none',
                                once: true,
                            },
                        },
                    ),
                );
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
                                trigger: image.closest('section'),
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
    }, []);
    const statItems = stats.length ? stats : search.stats;
    const featureItems = about.features?.slice(0, 4) ?? [
        {
            stat: '01',
            title: 'Thoughtful design',
            description: 'Homes shaped around real life.',
        },
        {
            stat: '02',
            title: 'Quality materials',
            description: 'Made to last beautifully.',
        },
        {
            stat: '03',
            title: 'Connected places',
            description: 'A stronger sense of belonging.',
        },
        {
            stat: '04',
            title: 'Everyday ease',
            description: 'Luxury measured in how a day feels.',
        },
    ];
    return (
        <div
            ref={root}
            className={`practice-page practice-motion-ready ${introActive ? 'practice-intro-active' : 'practice-intro-done'}`}
        >
            {introActive && (
                <div className="practice-intro-bars" aria-hidden="true" />
            )}
            <div className="practice-progress">
                <span />
            </div>
            <Hero headline={headline} slides={slides} />
            <Search search={search} />
            <section className="practice-section practice-statement">
                <div className="practice-shell">
                    <Label number="03">About us</Label>
                    <div className="practice-statement-grid">
                        <Display className="practice-reveal">
                            {about.heading || 'Timeless'}
                            <br />
                            <em>design.</em>
                            <br />
                            Built for
                            <br />
                            living.
                        </Display>
                        <Image
                            media={null}
                            fallback={livingReference}
                            alt="Contemporary residential interior"
                            className="practice-image-reveal"
                        />
                        <div className="practice-note practice-reveal">
                            <p>
                                {about.intro ||
                                    'A considered approach to creating places that feel as good as they look.'}
                            </p>
                            <Pill href="/about">Discover more</Pill>
                        </div>
                    </div>
                </div>
            </section>
            <section className="practice-section practice-stats">
                <div className="practice-shell">
                    <Label number="04">By the numbers</Label>
                    <div className="practice-stats-field">
                        {statItems.slice(0, 4).map((item, index) => {
                            const numeric = Number(
                                item.value.replace(/[^0-9.]/g, ''),
                            );
                            return (
                                <div
                                    className={`practice-stat practice-stat-${index + 1} practice-reveal`}
                                    key={`${item.value}-${item.label}`}
                                >
                                    <strong>
                                        <span
                                            className="practice-count"
                                            data-target={numeric}
                                        >
                                            {numeric || item.value}
                                        </span>
                                    </strong>
                                    <small>{item.label}</small>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
            <section className="practice-section practice-residences">
                <div className="practice-shell">
                    <Label number="05">Featured projects</Label>
                    <div className="practice-residence-heading practice-reveal">
                        <span>Our collection</span>
                        <Display>
                            Spaces with
                            <br />
                            <em>point of view.</em>
                        </Display>
                    </div>
                    <ProjectsSlider projects={featured} />
                </div>
            </section>
            <section className="practice-section practice-vision">
                <div className="practice-shell">
                    <Label number="06">A way of living</Label>
                    <div className="practice-vision-stage practice-vision-expand">
                        <Image
                            media={null}
                            fallback={livingReference}
                            alt="Light-filled living space"
                            className="practice-parallax"
                        />
                        <div className="practice-vision-copy practice-reveal">
                            <Display>
                                A vision of
                                <br />
                                <em>inspired</em>
                                <br />
                                living.
                            </Display>
                            <p>
                                {about.why_text ||
                                    'Every detail is composed to make room for what matters: light, movement, connection, and stillness.'}
                            </p>
                            <Pill href="/services">Explore our services</Pill>
                        </div>
                    </div>
                </div>
            </section>
            <section className="practice-section practice-wellness">
                <div className="practice-shell">
                    <Label number="07">Considered in every detail</Label>
                    <div className="practice-wellness-grid">
                        <div className="practice-wellness-copy practice-reveal">
                            <Display>
                                Designed
                                <br />
                                for your
                                <br />
                                <em>every day.</em>
                            </Display>
                            <p>
                                {about.services?.[0]?.description ||
                                    'A considered rhythm of spaces, materials, and service designed around the way you want to live.'}
                            </p>
                            <Pill href="/properties">Explore properties</Pill>
                        </div>
                        <Image
                            media={null}
                            fallback={wellnessReference}
                            alt="Sculptural interior detail"
                            className="practice-image-reveal"
                        />
                    </div>
                </div>
            </section>
            <section className="practice-section practice-mosaic">
                <div className="practice-shell">
                    <Label number="08">The difference is in the detail</Label>
                    <div className="practice-mosaic-stage">
                        <img
                            src={interiorReference}
                            alt="Residential interior"
                        />
                        <div className="practice-mosaic-overlay" />
                        {featureItems.map((item, index) => (
                            <article
                                className={`practice-mosaic-card practice-card-${index + 1} practice-reveal`}
                                key={`${item.title}-${index}`}
                            >
                                <b>{item.stat || `0${index + 1}`}</b>
                                <h3>{item.title}</h3>
                                <p>{item.description}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>
            <TestimonialsSlider testimonials={testimonials} />
            <section className="practice-closing practice-dark">
                <div
                    className="practice-closing-image practice-parallax"
                    style={{
                        backgroundImage: `url(${heroReference})`,
                    }}
                />
                <div className="practice-shade" />
                <div className="practice-closing-copy practice-reveal">
                    <span className="practice-eyebrow">
                        {about.cta_heading
                            ? 'Let’s work together'
                            : 'Find your next place'}
                    </span>
                    <Display>
                        {about.cta_heading || (
                            <>
                                Come home
                                <br />
                                <em>to something</em>
                                <br />
                                considered.
                            </>
                        )}
                    </Display>
                    <Pill href="/contact">Contact us</Pill>
                </div>
                <footer className="practice-closing-footer">
                    <div>
                        <strong>{site.name}</strong>
                        {(site.footer.about || site.tagline) && (
                            <p>{site.footer.about || site.tagline}</p>
                        )}
                    </div>
                    <div>
                        <span>Explore</span>
                        {(site.menus.footer_primary ?? [])
                            .slice(0, 4)
                            .map((link) => (
                                <SmartLink
                                    key={link.id}
                                    href={link.url}
                                    newTab={link.new_tab}
                                >
                                    {link.label}
                                </SmartLink>
                            ))}
                    </div>
                    <div>
                        <span>Contact</span>
                        {site.contact.email && (
                            <a href={`mailto:${site.contact.email}`}>
                                {site.contact.email}
                            </a>
                        )}
                        {(site.contact.phone_secondary ||
                            site.contact.phone) && (
                            <a
                                href={`tel:${(site.contact.phone_secondary || site.contact.phone)?.replace(/[^\d+]/g, '')}`}
                            >
                                {site.contact.phone_secondary ||
                                    site.contact.phone}
                            </a>
                        )}
                        {site.contact.address && <p>{site.contact.address}</p>}
                    </div>
                </footer>
                <div className="practice-closing-legal">
                    <span>{site.footer.copyright}</span>
                    <span>
                        {(site.menus.footer_legal ?? []).map((link) => (
                            <SmartLink
                                key={link.id}
                                href={link.url}
                                newTab={link.new_tab}
                            >
                                {link.label}
                            </SmartLink>
                        ))}
                    </span>
                </div>
            </section>
        </div>
    );
}
