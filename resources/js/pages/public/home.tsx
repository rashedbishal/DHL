import { router, usePage } from '@inertiajs/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { Display, Label, Pill } from '@/components/site/practice-ui';
import { SiteClosing } from '@/components/site/site-closing';
import { SmartLink } from '@/components/site/smart-link';
import { ThemeSelect } from '@/components/site/theme-select';
import type { MediaItem, ProjectCard, SiteData } from '@/types';
import heroReference from '@/assets/practice/hero-exterior.webp';
import livingReference from '@/assets/practice/living-room.webp';
import wellnessReference from '@/assets/practice/wellness.webp';
import interiorReference from '@/assets/practice/interior-composite.webp';

const HERO_INTERVAL_MS = 6000;
/** Final zoom of a hero slide's slow push-in (starts at 1). */
const HERO_ZOOM_TO = 1.08;

type Slide = {
    id: number;
    title: string;
    description: string;
    image: MediaItem | null;
    url: string | null;
};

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
    const heroRef = useRef<HTMLElement>(null);
    const current = slides[active];
    const references = [
        heroReference,
        livingReference,
        wellnessReference,
        interiorReference,
    ];
    // One picture per banner; the built-in ones only stand in for a missing upload.
    const pictures = (slides.length ? slides : references.slice(0, 1)).map(
        (slide, index) =>
            (typeof slide === 'string' ? null : slide.image?.url) ??
            references[index % references.length],
    );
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
        // A slow push-in over the slide's whole duration. It runs on an inner
        // layer (via --zoom), so it stacks with the entrance scale and the
        // parallax on the outer layer instead of fighting them. The leaving
        // slide keeps its last zoom while it fades out.
        const zoom = gsap.fromTo(
            activeImage.firstElementChild,
            { '--zoom': 1 },
            {
                '--zoom': HERO_ZOOM_TO,
                duration: HERO_INTERVAL_MS / 1000,
                ease: 'none',
            },
        );
        return () => {
            tween.kill();
            zoom.kill();
            gsap.killTweensOf(images, 'opacity,scale');
            gsap.set(images, { clearProps: 'opacity,scale' });
        };
    }, [active]);
    return (
        <section ref={heroRef} className="practice-hero practice-dark">
            <div className="practice-hero-images" aria-hidden="true">
                {pictures.map((picture, index) => (
                    <div
                        className={`practice-hero-image practice-parallax ${index === active ? 'is-active' : ''}`}
                        key={index}
                    >
                        <div
                            className="practice-hero-zoom"
                            style={{ backgroundImage: `url("${picture}")` }}
                        />
                    </div>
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
                    {current?.url ? (
                        <SmartLink href={current.url}>
                            {current.title} ↗
                        </SmartLink>
                    ) : (
                        <span>
                            {current?.title ?? 'Properties / Bangladesh'}
                        </span>
                    )}
                </div>
            </div>
            <div className="practice-hero-bottom">
                <span className="practice-scroll-line" />
                Scroll to explore
            </div>
            {slides.length > 1 && (
                <div
                    className="practice-hero-dots"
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
                                        item.cover_image?.url ??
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
                {testimonial.photo && (
                    <img src={testimonial.photo.url} alt="" loading="lazy" />
                )}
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
                        <ThemeSelect
                            name="location"
                            emptyLabel="Any location"
                            options={search.locations.map((item) => ({
                                value: String(item.id),
                                label: item.name,
                            }))}
                        />
                    </label>
                    <label>
                        <span>Project type</span>
                        <ThemeSelect
                            name="type"
                            emptyLabel="Any type"
                            options={search.types.map((item) => ({
                                value: item.key,
                                label: item.name,
                            }))}
                        />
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
            className={`practice-page practice-motion-ready ${introActive ? 'practice-intro-active' : 'practice-intro-done'}`}
        >
            {introActive && (
                <div className="practice-intro-bars" aria-hidden="true" />
            )}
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
                    <Label number="06">
                        {about.why_heading || 'A way of living'}
                    </Label>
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
                            {about.services?.length ? (
                                <dl className="practice-service-list">
                                    {about.services.map((service, index) => (
                                        <div key={index}>
                                            <dt>{service.title}</dt>
                                            <dd>{service.description}</dd>
                                        </div>
                                    ))}
                                </dl>
                            ) : (
                                <p>
                                    A considered rhythm of spaces, materials,
                                    and service designed around the way you want
                                    to live.
                                </p>
                            )}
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
            <SiteClosing
                site={site}
                eyebrow={about.cta_heading ? 'Let’s work together' : undefined}
                heading={about.cta_heading}
                text={about.cta_text}
            />
        </div>
    );
}
