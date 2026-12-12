import type { Slide } from '@/components/site/hero-carousel';
import { HeroCarousel } from '@/components/site/hero-carousel';
import type { ProjectSearchData } from '@/components/site/project-search';
import { ProjectSearch } from '@/components/site/project-search';
import { CtaSection } from '@/components/site/sections/cta';
import { FeaturesSection } from '@/components/site/sections/features';
import { ImageTextSection } from '@/components/site/sections/image-text';
import { ProjectsSection } from '@/components/site/sections/projects';
import { ServiceGrid } from '@/components/site/sections/services';
import { StatsSection } from '@/components/site/sections/stats';
import { TestimonialsSection } from '@/components/site/sections/testimonials';
import type { MediaItem, ProjectCard } from '@/types';

type Props = {
    headline: string;
    slides: Slide[];
    search: ProjectSearchData;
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

const escape = (text: string) =>
    text.replace(
        /[&<>"]/g,
        (c) =>
            ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c,
    );

export default function Home({
    headline,
    slides,
    search,
    featured,
    about,
    stats,
    testimonials,
}: Props) {
    return (
        <>
            <HeroCarousel
                headline={headline || 'Homes built to last'}
                slides={slides}
            />
            <ProjectSearch search={search} />
            <ProjectsSection
                headingAs="h2"
                isFirst={false}
                data={{
                    eyebrow: null,
                    heading: 'Featured projects',
                    subheading: null,
                    cta_label: 'Explore all properties',
                    cta_url: '/properties',
                    items: featured,
                }}
            />
            {about.heading && (
                <ImageTextSection
                    headingAs="h2"
                    isFirst={false}
                    data={{
                        eyebrow: null,
                        heading: about.heading,
                        body: `<p>${escape(about.intro ?? '')}</p>`,
                        image: null,
                        image_position: 'right',
                        cta_label: 'More about us',
                        cta_url: '/about',
                    }}
                />
            )}
            <StatsSection
                headingAs="h2"
                isFirst={false}
                data={{ eyebrow: null, heading: null, items: stats }}
            />
            {(about.services?.length ?? 0) > 0 && (
                <section className="pb-20 md:pb-28">
                    <div className="container-site pt-20">
                        <ServiceGrid
                            items={about.services!.map((service, index) => ({
                                id: index,
                                title: service.title,
                                summary: service.description,
                                icon: null,
                                url: '/services',
                            }))}
                        />
                    </div>
                </section>
            )}
            <FeaturesSection
                headingAs="h2"
                isFirst={false}
                data={{
                    eyebrow: null,
                    heading: about.why_heading ?? null,
                    subheading: about.why_text ?? null,
                    items: about.features ?? [],
                }}
            />
            <TestimonialsSection
                headingAs="h2"
                isFirst={false}
                data={{
                    eyebrow: null,
                    heading: 'What our clients say',
                    items: testimonials,
                }}
            />
            {about.cta_heading && (
                <CtaSection
                    headingAs="h2"
                    isFirst={false}
                    data={{
                        heading: about.cta_heading,
                        body: about.cta_text ?? null,
                        background_image: null,
                        primary_cta_label: 'Contact us',
                        primary_cta_url: '/contact',
                        secondary_cta_label: 'View projects',
                        secondary_cta_url: '/properties',
                    }}
                />
            )}
        </>
    );
}
