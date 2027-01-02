import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { Swiper as SwiperInstance } from 'swiper';
import { A11y, Autoplay, EffectCreative } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import 'swiper/css/effect-creative';
import { Display, Label, Pill } from '@/components/site/practice-ui';
import { ProjectCard } from '@/components/site/project-card';
import { SiteClosing } from '@/components/site/site-closing';
import { PauseButton, SliderControls } from '@/components/site/slider-controls';
import { StatsGrid } from '@/components/site/sections/stats';
import { SmartLink } from '@/components/site/smart-link';
import { ThemeSelect } from '@/components/site/theme-select';
import { useSlider } from '@/hooks/use-slider';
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
const PROJECT_INTERVAL_MS = 4500;
const TESTIMONIAL_INTERVAL_MS = 6500;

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
    const slider = useSlider();
    const steps = useRef<HTMLDivElement>(null);
    const many = slides.length > 1;
    // One picture per banner; the built-in one only stands in when there is none.
    const pictures = slides.length
        ? slides.map((slide) => ({
              url: slide.image?.url ?? heroReference,
              alt: slide.title,
          }))
        : [{ url: heroReference, alt: '' }];

    // Written straight to the page: this runs on every frame.
    const showProgress = (_: SwiperInstance, _ms: number, left: number) =>
        steps.current?.style.setProperty('--done', String(1 - left));

    return (
        <section className="practice-hero practice-dark" ref={slider.frame}>
            <div className="photo-split container-site">
                <Swiper
                    {...slider.props}
                    className="photo-split-photo"
                    modules={[A11y, Autoplay, EffectCreative]}
                    speed={slider.still ? 0 : 1200}
                    effect="creative"
                    creativeEffect={{
                        prev: { translate: ['-30%', 0, -1], shadow: true },
                        next: { translate: ['100%', 0, 0] },
                    }}
                    loop={many}
                    enabled={many}
                    autoplay={{
                        delay: HERO_INTERVAL_MS,
                        disableOnInteraction: false,
                    }}
                    onAutoplayTimeLeft={showProgress}
                >
                    {pictures.map((picture, index) => (
                        <SwiperSlide key={index} className="bg-band">
                            <img
                                src={picture.url}
                                alt={picture.alt}
                                draggable={false}
                                loading={index === 0 ? 'eager' : 'lazy'}
                                fetchPriority={index === 0 ? 'high' : 'low'}
                                className="practice-hero-photo h-full w-full object-cover object-[50%_30%]"
                            />
                        </SwiperSlide>
                    ))}
                </Swiper>
                <div className="practice-hero-reveal min-w-0">
                    <h1>{headline || 'Homes built to last'}</h1>
                    {/* As tall as the longest banner text, so nothing jumps. */}
                    <div className="mt-6 grid md:mt-10">
                        {slides.map((slide, index) => (
                            <div
                                key={slide.id}
                                className={`practice-hero-text ${index === slider.index ? 'is-active' : ''}`}
                            >
                                {slide.url ? (
                                    <SmartLink
                                        href={slide.url}
                                        className="inline-block py-1 text-lg underline decoration-ivory/40 underline-offset-[6px] hover:decoration-ivory md:text-xl"
                                    >
                                        {slide.title}
                                    </SmartLink>
                                ) : (
                                    <p className="py-1 text-lg md:text-xl">
                                        {slide.title}
                                    </p>
                                )}
                                <p className="mt-2 max-w-md leading-relaxed text-ivory/75">
                                    {slide.description}
                                </p>
                            </div>
                        ))}
                    </div>
                    {many && (
                        <div
                            ref={steps}
                            className="practice-hero-steps mt-4 md:mt-8"
                        >
                            {slides.map((slide, index) => (
                                <button
                                    key={slide.id}
                                    type="button"
                                    className="step"
                                    aria-label={`Show ${slide.title}`}
                                    aria-current={slider.index === index}
                                    onClick={() =>
                                        slider.swiper?.slideToLoop(index)
                                    }
                                >
                                    <span>
                                        <i
                                            className={
                                                index < slider.index
                                                    ? 'is-done'
                                                    : ''
                                            }
                                        />
                                    </span>
                                </button>
                            ))}
                            <PauseButton
                                slider={slider}
                                what="banners"
                                className="ml-2"
                            />
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

/** More projects than fit in one row. */
const MOST_IN_VIEW = 3;

function ProjectsSlider({ projects }: { projects: ProjectCardData[] }) {
    const slider = useSlider();

    if (!projects.length) return null;

    return (
        <div ref={slider.frame} className="mt-8 md:mt-12">
            <Swiper
                {...slider.props}
                className="practice-projects"
                modules={[A11y, Autoplay]}
                slidesPerView={2}
                spaceBetween={12}
                breakpoints={{
                    768: { slidesPerView: 2, spaceBetween: 24 },
                    1024: { slidesPerView: MOST_IN_VIEW, spaceBetween: 24 },
                }}
                // An endless row needs a card waiting outside the frame.
                loop={projects.length > MOST_IN_VIEW}
                rewind={projects.length <= MOST_IN_VIEW}
                autoplay={{
                    delay: PROJECT_INTERVAL_MS,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                }}
            >
                {projects.map((project) => (
                    <SwiperSlide key={project.id}>
                        <ProjectCard project={project} />
                    </SwiperSlide>
                ))}
            </Swiper>
            {projects.length > 1 && (
                <SliderControls
                    slider={slider}
                    what="projects"
                    count={projects.length}
                    // Nothing to slide when every card already fits.
                    className={`mt-5 ${projects.length <= 2 ? 'hidden' : projects.length <= MOST_IN_VIEW ? 'lg:hidden' : ''}`}
                />
            )}
        </div>
    );
}

/** An endless row with a card on each side needs at least this many. */
const TESTIMONIALS_IN_ROW = 8;

function TestimonialCard({
    testimonial,
}: {
    testimonial: Props['testimonials'][number];
}) {
    return (
        <figure className="practice-testimonial-card">
            <blockquote>“{testimonial.quote}”</blockquote>
            <figcaption>
                {testimonial.photo && (
                    <img
                        src={testimonial.photo.url}
                        alt=""
                        width={52}
                        height={52}
                        loading="lazy"
                        draggable={false}
                    />
                )}
                <strong>{testimonial.author_name}</strong>
                {testimonial.author_title && (
                    <span>{testimonial.author_title}</span>
                )}
            </figcaption>
        </figure>
    );
}

function Testimonials({
    testimonials,
}: {
    testimonials: Props['testimonials'];
}) {
    const slider = useSlider();
    const count = testimonials.length;

    if (!count) return null;

    const copies = Math.ceil(TESTIMONIALS_IN_ROW / count);

    return (
        <section className="practice-testimonial" ref={slider.frame}>
            <div className="practice-shell">
                <h2 className="practice-label">What our clients say</h2>
                {count < 3 ? (
                    <div className="mt-8 grid gap-4 md:grid-cols-2">
                        {testimonials.map((testimonial) => (
                            <TestimonialCard
                                key={testimonial.id}
                                testimonial={testimonial}
                            />
                        ))}
                    </div>
                ) : (
                    <>
                        <Swiper
                            {...slider.props}
                            className="practice-testimonials"
                            modules={[A11y, Autoplay]}
                            centeredSlides
                            slideToClickedSlide
                            loop
                            slidesPerView={1}
                            spaceBetween={16}
                            breakpoints={{ 800: { slidesPerView: 3 } }}
                            autoplay={{
                                delay: TESTIMONIAL_INTERVAL_MS,
                                disableOnInteraction: false,
                                pauseOnMouseEnter: true,
                            }}
                        >
                            {Array.from(
                                { length: copies * count },
                                (_, slide) => (
                                    <SwiperSlide key={slide}>
                                        <TestimonialCard
                                            testimonial={
                                                testimonials[slide % count]
                                            }
                                        />
                                    </SwiperSlide>
                                ),
                            )}
                        </Swiper>
                        <SliderControls
                            slider={slider}
                            what="testimonials"
                            count={count}
                        />
                    </>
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
                <Label>Find your next place</Label>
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
                        Search <span aria-hidden="true">↗</span>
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
                    <Label>About us</Label>
                    <div className="practice-statement-grid">
                        <Display className="practice-reveal">
                            {about.heading || (
                                <>
                                    Timeless
                                    <br />
                                    <em>design.</em>
                                    <br />
                                    Built for
                                    <br />
                                    living.
                                </>
                            )}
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
            <section className="practice-section">
                <div className="practice-shell">
                    <Label>By the numbers</Label>
                    <StatsGrid
                        items={statItems.slice(0, 4)}
                        className="mt-8 md:mt-12"
                    />
                </div>
            </section>
            <section className="practice-section practice-residences">
                <div className="practice-shell">
                    <Label>Featured projects</Label>
                    <div className="practice-reveal pt-8 md:pt-12">
                        <Display>
                            Spaces with <em>point of view.</em>
                        </Display>
                    </div>
                    <ProjectsSlider projects={featured} />
                </div>
            </section>
            <section className="practice-section practice-vision">
                <div className="practice-shell">
                    <Label>{about.why_heading || 'A way of living'}</Label>
                </div>
                <div className="practice-vision-stage practice-vision-expand">
                    <Image
                        media={null}
                        fallback={livingReference}
                        alt="Light-filled living space"
                        className="practice-parallax"
                    />
                    <div className="practice-vision-copy practice-reveal">
                        <Display>
                            A vision of <em>inspired</em> living.
                        </Display>
                        <p>
                            {about.why_text ||
                                'Every detail is composed to make room for what matters: light, movement, connection, and stillness.'}
                        </p>
                        <Pill href="/services">Explore our services</Pill>
                    </div>
                </div>
            </section>
            <section className="practice-section practice-wellness">
                <div className="practice-shell">
                    <Label>Considered in every detail</Label>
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
                    <Label>The difference is in the detail</Label>
                    <div className="practice-mosaic-stage">
                        <img
                            src={interiorReference}
                            alt="Residential interior"
                            loading="lazy"
                        />
                        <div className="practice-mosaic-cards">
                            {featureItems.map((item, index) => (
                                <article
                                    className="practice-reveal"
                                    key={`${item.title}-${index}`}
                                >
                                    <b>{item.stat || `0${index + 1}`}</b>
                                    <h3>{item.title}</h3>
                                    <p>{item.description}</p>
                                </article>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
            <Testimonials testimonials={testimonials} />
            <SiteClosing
                site={site}
                eyebrow={about.cta_heading ? 'Let’s work together' : undefined}
                heading={about.cta_heading}
                text={about.cta_text}
            />
        </div>
    );
}
