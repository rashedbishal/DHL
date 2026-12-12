import { usePage } from '@inertiajs/react';
import { PageHeader } from '@/components/site/page-header';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { Label, ParallaxBand } from '@/components/site/practice-ui';
import { RichHeading } from '@/components/site/rich-heading';
import { CtaSection } from '@/components/site/sections/cta';
import { FeaturesSection } from '@/components/site/sections/features';
import { StatsSection } from '@/components/site/sections/stats';
import { SiteButton } from '@/components/site/site-button';
import type { MediaItem, SeoData } from '@/types';

type Props = {
    content: {
        hero_title?: string;
        hero_subtitle?: string;
        hero_credentials?: string;
        hero_image: MediaItem | null;
        story_heading?: string;
        story_paragraphs?: string[];
        story_image: MediaItem | null;
        years_value?: string;
        years_label?: string;
        values_heading?: string;
        values_intro?: string;
        values?: { title: string; description: string }[];
        md_title?: string;
        md_name?: string;
        md_summary?: string;
        md_image: MediaItem | null;
        cta_heading?: string;
        cta_text?: string;
    };
    stats: { value: string; label: string }[];
};

export default function About({ content, stats }: Props) {
    const { seo } = usePage<{ seo: SeoData }>().props;

    return (
        <>
            <PageHeader
                title={content.hero_title ?? 'About us'}
                eyebrow={content.hero_credentials}
                intro={content.hero_subtitle}
                breadcrumbs={seo.breadcrumbs}
            />
            <ParallaxBand media={content.hero_image} alt={content.hero_title} />
            <section className="py-20 md:py-28">
                <div className="container-site">
                    <Label number="01" className="mb-12 md:mb-20">
                        Our story
                    </Label>
                </div>
                <div className="container-site grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
                    <div className="practice-reveal">
                        <RichHeading
                            text={content.story_heading}
                            className="practice-section-title text-ink"
                        />
                        {content.story_paragraphs?.map((paragraph, index) => (
                            <p
                                key={index}
                                className="mt-6 text-lg leading-relaxed whitespace-pre-line text-stone"
                            >
                                {paragraph}
                            </p>
                        ))}
                    </div>
                    <div className="relative">
                        <ResponsiveImage
                            media={content.story_image}
                            placeholderLabel={content.story_heading}
                            className="practice-image-reveal aspect-[6/5] w-full rounded-md"
                        />
                        {content.years_value && (
                            <p className="absolute bottom-4 left-4 rounded-md bg-ink px-5 py-3 text-paper">
                                <span className="block font-display text-3xl">
                                    {content.years_value}
                                </span>
                                <span className="text-sm text-paper/70">
                                    {content.years_label}
                                </span>
                            </p>
                        )}
                    </div>
                </div>
            </section>
            <StatsSection
                headingAs="h2"
                isFirst={false}
                data={{
                    eyebrow: null,
                    heading: null,
                    items: stats,
                    label: { number: '02', text: 'By the numbers' },
                }}
            />
            <FeaturesSection
                headingAs="h2"
                isFirst={false}
                data={{
                    eyebrow: null,
                    heading: content.values_heading ?? null,
                    subheading: content.values_intro ?? null,
                    items: content.values ?? [],
                    label: { number: '03', text: 'Our values' },
                }}
            />
            <section className="py-20 md:py-28">
                <div className="container-site">
                    <Label number="04" className="mb-12 md:mb-20">
                        Leadership
                    </Label>
                </div>
                <div className="container-site grid items-center gap-12 md:grid-cols-[1fr_2fr]">
                    <ResponsiveImage
                        media={content.md_image}
                        placeholderLabel={content.md_name || content.md_title}
                        className="practice-image-reveal aspect-[4/5] w-full max-w-sm rounded-md"
                    />
                    <div className="practice-reveal">
                        <p className="eyebrow">{content.md_title}</p>
                        <RichHeading
                            text={content.md_name || content.md_title}
                            className="practice-section-title mt-3 text-ink"
                        />
                        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-stone">
                            {content.md_summary}
                        </p>
                        <SiteButton
                            href="/managing-director"
                            variant="outline"
                            className="mt-8"
                        >
                            Read the message
                        </SiteButton>
                    </div>
                </div>
            </section>
            {content.cta_heading && (
                <CtaSection
                    headingAs="h2"
                    isFirst={false}
                    data={{
                        heading: content.cta_heading,
                        body: content.cta_text ?? null,
                        background_image: null,
                        primary_cta_label: 'Contact us',
                        primary_cta_url: '/contact',
                        secondary_cta_label: null,
                        secondary_cta_url: null,
                    }}
                />
            )}
        </>
    );
}
