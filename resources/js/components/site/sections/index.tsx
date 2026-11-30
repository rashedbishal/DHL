import type { ComponentType } from 'react';
import type { Section } from '@/types';
import { BannerSection } from './banner';
import { BlogSection } from './blog';
import { ContactSection } from './contact';
import { CtaSection } from './cta';
import { FaqSection } from './faq';
import { FeaturesSection } from './features';
import { GallerySection } from './gallery';
import { HeroSection } from './hero';
import { ImageTextSection } from './image-text';
import { LocationsSection } from './locations';
import { ProjectsSection } from './projects';
import { PropertiesSection } from './properties';
import { PropertySearchSection } from './property-search';
import { RichTextSection } from './rich-text';
import { ServicesSection } from './services';
import { StatsSection } from './stats';
import { TeamSection } from './team';
import { TestimonialsSection } from './testimonials';
import type { SectionProps } from './types';
import { VideosSection } from './videos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const registry: Record<string, ComponentType<SectionProps<any>>> = {
    hero: HeroSection,
    property_search: PropertySearchSection,
    properties: PropertiesSection,
    stats: StatsSection,
    image_text: ImageTextSection,
    features: FeaturesSection,
    services: ServicesSection,
    projects: ProjectsSection,
    locations: LocationsSection,
    testimonials: TestimonialsSection,
    gallery: GallerySection,
    videos: VideosSection,
    banner: BannerSection,
    cta: CtaSection,
    rich_text: RichTextSection,
    faq: FaqSection,
    team: TeamSection,
    blog: BlogSection,
    contact: ContactSection,
};

/**
 * Renders CMS sections in order. The first section's heading becomes the page
 * H1 unless the page renders its own title header.
 */
export function SectionRenderer({
    sections,
    titleRenderedByPage,
}: {
    sections: Section[];
    titleRenderedByPage: boolean;
}) {
    return (
        <>
            {sections.map((section, index) => {
                const Component = registry[section.type];

                if (!Component) {
                    return null;
                }

                const isFirst = index === 0;

                return (
                    <Component
                        key={section.id}
                        data={section.data}
                        isFirst={isFirst && !titleRenderedByPage}
                        headingAs={
                            isFirst && !titleRenderedByPage ? 'h1' : 'h2'
                        }
                    />
                );
            })}
        </>
    );
}
