import { router, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Display, Label, Pill } from '@/components/site/practice-ui';
import { ProjectCard } from '@/components/site/project-card';
import { SiteClosing } from '@/components/site/site-closing';
import { SmartLink } from '@/components/site/smart-link';
import { ThemeSelect } from '@/components/site/theme-select';
import type {
    MediaItem,
    ProjectCard as ProjectCardData,
    SiteData,
} from '@/types';
import heroReference from '@/assets/practice/hero-exterior.webp';
import livingReference from '@/assets/practice/living-room.webp';
import wellnessReference from '@/assets/practice/wellness.webp';
import interiorReference from '@/assets/practice/interior-composite.webp';

const HERO_INTERVAL_MS = 6000;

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
    featured: ProjectCardData[];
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
            <img
                src={media?.url ?? fallback}
                alt={media?.alt ?? alt}
                loading="lazy"
            />
        </div>
    );
}

function Hero({ headline, slides }: { headline: string; slides: Slide[] }) {
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const current = slides[active];
    // One picture per banner; the built-in one only stands in when there is none.
    const pictures = slides.length
        ? slides.map((slide) => slide.image?.url ?? heroReference)
        : [heroReference];

    return (
        <section className="practice-hero practice-dark">
            <div className="photo-split container-site">
                <div className="photo-split-photo">
                    {pictures.map((picture, index) => (
                        <img
                            key={index}
                            src={picture}
                            alt={slides[index]?.title ?? ''}
                            aria-hidden={index !== active}
                            loading={index === 0 ? 'eager' : 'lazy'}
                            fetchPriority={index === 0 ? 'high' : 'low'}
                            className={`practice-hero-photo h-full w-full object-cover object-[50%_30%] ${index === active ? 'is-active' : ''}`}
                        />
                    ))}
                </div>
                <div className="practice-hero-reveal min-w-0">
                    <h1>{headline || 'Homes built to last'}</h1>
                    {/* As tall as the longest banner text, so nothing jumps. */}
                    <div className="mt-6 grid md:mt-10">
                        {slides.map((slide, index) => (
                            <div
                                key={slide.id}
                                className={`col-start-1 row-start-1 ${index === active ? '' : 'invisible'}`}
                            >
                                {slide.url ? (
                                    <SmartLink
                                        href={slide.url}
                                        className="text-lg underline decoration-ivory/40 underline-offset-[6px] hover:decoration-ivory md:text-xl"
                                    >
                                        {slide.title}
                                    </SmartLink>
                                ) : (
                                    <p className="text-lg md:text-xl">
                                        {slide.title}
                                    </p>
                                )}
                                <p className="mt-3 max-w-md leading-relaxed text-ivory/75">
                                    {slide.description}
                                </p>
                            </div>
                        ))}
                    </div>
                    {slides.length > 1 && (
                        <div
                            className={`practice-hero-steps mt-4 md:mt-8 ${paused ? 'is-paused' : ''}`}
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
                                    className="step"
                                    aria-label={`Show ${slide.title}`}
                                    aria-current={active === index}
                                    onClick={() => setActive(index)}
                                >
                                    <span>
                                        <i
                                            className={
                                                index < active ? 'is-done' : ''
                                            }
                                            onAnimationEnd={() => {
                                                if (slide === current)
                                                    setActive(
                                                        (index + 1) %
                                                            slides.length,
                                                    );
                                            }}
                                        />
                                    </span>
                                </button>
                            ))}
                            <button
                                type="button"
                                className="pause inline-flex size-11 cursor-pointer items-center justify-center"
                                aria-label={
                                    paused ? 'Play banners' : 'Pause banners'
                                }
                                onClick={() => setPaused(!paused)}
                            >
                                {paused ? (
                                    <Play
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Pause
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

/** A row that scrolls by swipe, wheel, keyboard or the arrows. */
function ProjectsSlider({ projects }: { projects: ProjectCardData[] }) {
    const rowRef = useRef<HTMLUListElement>(null);
    const [view, setView] = useState({ first: 0, count: projects.length });

    useEffect(() => {
        const row = rowRef.current;
        if (!row) return;

        const update = () => {
            const [one, two] = row.children as unknown as HTMLElement[];
            const step = two ? two.offsetLeft - one.offsetLeft : 0;
            const count = step ? Math.round(row.clientWidth / step) : 1;
            const first = step ? Math.round(row.scrollLeft / step) : 0;
            setView((old) =>
                old.first === first && old.count === count
                    ? old
                    : { first, count },
            );
        };

        update();
        row.addEventListener('scroll', update, { passive: true });
        const observer = new ResizeObserver(update);
        observer.observe(row);

        return () => {
            row.removeEventListener('scroll', update);
            observer.disconnect();
        };
    }, [projects.length]);

    if (!projects.length) return null;

    const last = Math.min(view.first + view.count, projects.length);
    const move = (direction: number) => {
        const row = rowRef.current;
        row?.scrollBy({ left: direction * row.clientWidth });
    };
    const arrow =
        'inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-ivory/40 transition-colors hover:bg-ivory hover:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory disabled:pointer-events-none disabled:opacity-35';

    return (
        <div className="mt-10 md:mt-16">
            <ul
                ref={rowRef}
                className="grid snap-x snap-mandatory [scrollbar-width:none] auto-cols-[calc((100%-0.75rem)/2)] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth md:auto-cols-[calc((100%-1.5rem)/2)] md:gap-6 lg:auto-cols-[calc((100%-3rem)/3)]"
            >
                {projects.map((project) => (
                    <li key={project.id} className="snap-start">
                        <ProjectCard project={project} />
                    </li>
                ))}
            </ul>
            {projects.length > view.count && (
                <div className="mt-5 flex items-center justify-end gap-3">
                    <span className="mr-2 text-sm text-ivory/70 tabular-nums">
                        {view.first + 1}–{last} of {projects.length}
                    </span>
                    <button
                        type="button"
                        className={arrow}
                        onClick={() => move(-1)}
                        disabled={view.first === 0}
                        aria-label="Previous projects"
                    >
                        <ArrowLeft className="size-5" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className={arrow}
                        onClick={() => move(1)}
                        disabled={last === projects.length}
                        aria-label="Next projects"
                    >
                        <ArrowRight className="size-5" aria-hidden="true" />
                    </button>
                </div>
            )}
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
                            loading="lazy"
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
