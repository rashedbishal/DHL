import { ResponsiveImage } from '@/components/site/responsive-image';
import { RichHeading } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string;
    body: string | null;
    image: MediaItem | null;
    tone: 'dark' | 'light' | 'accent';
    cta_label: string | null;
    cta_url: string | null;
};

export function BannerSection({ data, headingAs }: SectionProps<Data>) {
    const light = data.tone === 'light';

    return (
        <section className="py-12 md:py-16" data-reveal>
            <div className="container-site">
                <div
                    className={cn(
                        'grid overflow-hidden rounded-md md:grid-cols-2',
                        data.tone === 'dark' && 'bg-ink text-paper',
                        data.tone === 'accent' && 'bg-brass text-paper',
                        light && 'bg-paper text-ink ring-1 ring-line',
                    )}
                >
                    <div className="flex flex-col justify-center p-10 md:p-14 lg:p-16">
                        {data.eyebrow && (
                            <p
                                className={cn(
                                    'mb-5 eyebrow',
                                    !light && 'text-paper/75',
                                )}
                            >
                                {data.eyebrow}
                            </p>
                        )}
                        <RichHeading
                            as={headingAs}
                            text={data.heading}
                            className="text-4xl md:text-5xl"
                        />
                        {data.body && (
                            <p
                                className={cn(
                                    'mt-5 text-lg leading-relaxed',
                                    light ? 'text-stone' : 'text-paper/80',
                                )}
                            >
                                {data.body}
                            </p>
                        )}
                        {data.cta_label && data.cta_url && (
                            <SiteButton
                                href={data.cta_url}
                                variant={light ? 'solid' : 'light'}
                                className="mt-9 self-start"
                            >
                                {data.cta_label}
                            </SiteButton>
                        )}
                    </div>
                    {data.image && (
                        <ResponsiveImage
                            media={data.image}
                            sizes="(min-width: 768px) 50vw, 100vw"
                            className="min-h-72 md:min-h-full"
                        />
                    )}
                </div>
            </div>
        </section>
    );
}
