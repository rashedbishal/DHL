import { ResponsiveImage } from '@/components/site/responsive-image';
import { RichHeading } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type Data = {
    heading: string;
    body: string | null;
    background_image: MediaItem | null;
    primary_cta_label: string | null;
    primary_cta_url: string | null;
    secondary_cta_label: string | null;
    secondary_cta_url: string | null;
};

export function CtaSection({ data, headingAs }: SectionProps<Data>) {
    return (
        <section className="relative isolate overflow-hidden bg-band py-24 text-ivory md:py-36">
            {data.background_image && (
                <div className="absolute inset-0 -z-10 opacity-35">
                    <ResponsiveImage
                        media={data.background_image}
                        alt=""
                        sizes="100vw"
                        className="h-full w-full"
                    />
                </div>
            )}
            <div
                className="container-site flex flex-col items-center text-center"
                data-reveal
            >
                <RichHeading
                    as={headingAs}
                    text={data.heading}
                    className="max-w-4xl text-4xl md:text-6xl [&_em]:text-[color-mix(in_oklab,var(--color-brass)_60%,white)]"
                />
                {data.body && (
                    <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/75">
                        {data.body}
                    </p>
                )}
                <div className="mt-10 flex flex-wrap justify-center gap-3">
                    {data.primary_cta_label && data.primary_cta_url && (
                        <SiteButton
                            href={data.primary_cta_url}
                            variant="light"
                            size="lg"
                        >
                            {data.primary_cta_label}
                        </SiteButton>
                    )}
                    {data.secondary_cta_label && data.secondary_cta_url && (
                        <SiteButton
                            href={data.secondary_cta_url}
                            variant="outline-light"
                            size="lg"
                        >
                            {data.secondary_cta_label}
                        </SiteButton>
                    )}
                </div>
            </div>
        </section>
    );
}
