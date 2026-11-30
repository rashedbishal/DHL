import { ResponsiveImage } from '@/components/site/responsive-image';
import { RichHeading } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import type { SearchOptions } from '@/components/site/property-search';
import { PropertySearch } from '@/components/site/property-search';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type HeroData = {
    eyebrow: string | null;
    heading: string;
    subheading: string | null;
    background_image: MediaItem | null;
    background_video: MediaItem | null;
    overlay: number;
    height: 'full' | 'large' | 'medium';
    primary_cta_label: string | null;
    primary_cta_url: string | null;
    secondary_cta_label: string | null;
    secondary_cta_url: string | null;
    show_search: boolean;
    search_options: SearchOptions | null;
};

export function HeroSection({
    data,
    headingAs,
    isFirst,
}: SectionProps<HeroData>) {
    const overlay = Math.min(85, Math.max(0, Number(data.overlay ?? 40))) / 100;

    return (
        <section
            className={cn(
                'relative isolate flex flex-col justify-end overflow-hidden bg-ink text-paper',
                data.height === 'full' && 'min-h-[100svh]',
                data.height === 'large' && 'min-h-[82svh]',
                data.height === 'medium' && 'min-h-[62svh]',
            )}
        >
            <div className="absolute inset-0 -z-10">
                {data.background_image && (
                    <ResponsiveImage
                        media={data.background_image}
                        alt=""
                        priority={isFirst}
                        sizes="100vw"
                        className="h-full w-full"
                        imgClassName="motion-safe:animate-ken-burns"
                    />
                )}
                {data.background_video && (
                    <video
                        className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        poster={data.background_image?.url}
                        aria-hidden="true"
                    >
                        <source
                            src={data.background_video.url}
                            type={data.background_video.mime_type}
                        />
                    </video>
                )}
                <div
                    className="absolute inset-0"
                    style={{
                        background: `linear-gradient(to top, rgb(0 0 0 / ${Math.min(0.9, overlay + 0.3)}) 0%, rgb(0 0 0 / ${overlay * 0.7}) 45%, rgb(0 0 0 / ${overlay * 0.35}) 100%)`,
                    }}
                />
            </div>

            <div className="container-site pt-36 pb-12 md:pt-44 md:pb-16">
                <div className="max-w-4xl motion-safe:animate-fade-up">
                    {data.eyebrow && (
                        <p className="mb-6 eyebrow text-paper/85">
                            {data.eyebrow}
                        </p>
                    )}
                    <RichHeading
                        as={headingAs}
                        text={data.heading}
                        className="text-[2.9rem] text-paper sm:text-6xl lg:text-[5.4rem] [&_em]:text-[color-mix(in_oklab,var(--color-brass)_60%,white)]"
                    />
                    {data.subheading && (
                        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-paper/80 md:text-xl">
                            {data.subheading}
                        </p>
                    )}
                    {(data.primary_cta_label || data.secondary_cta_label) && (
                        <div className="mt-10 flex flex-wrap gap-3">
                            {data.primary_cta_label && data.primary_cta_url && (
                                <SiteButton
                                    href={data.primary_cta_url}
                                    variant="light"
                                    size="lg"
                                >
                                    {data.primary_cta_label}
                                </SiteButton>
                            )}
                            {data.secondary_cta_label &&
                                data.secondary_cta_url && (
                                    <SiteButton
                                        href={data.secondary_cta_url}
                                        variant="outline-light"
                                        size="lg"
                                    >
                                        {data.secondary_cta_label}
                                    </SiteButton>
                                )}
                        </div>
                    )}
                </div>

                {data.show_search && data.search_options && (
                    <PropertySearch
                        options={data.search_options}
                        className="mt-14 max-w-5xl md:mt-20"
                    />
                )}
            </div>
        </section>
    );
}
