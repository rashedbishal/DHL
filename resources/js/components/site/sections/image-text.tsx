import { Prose } from '@/components/site/prose';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { RichHeading } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string;
    body: string;
    image: MediaItem | null;
    image_position: 'left' | 'right';
    cta_label: string | null;
    cta_url: string | null;
};

export function ImageTextSection({
    data,
    headingAs,
    isFirst,
}: SectionProps<Data>) {
    return (
        <section className="py-20 md:py-28">
            <div className="container-site grid items-center gap-12 lg:grid-cols-12 lg:gap-20">
                <div
                    className={cn(
                        'lg:col-span-5',
                        data.image_position === 'left'
                            ? 'lg:order-2'
                            : 'lg:order-1',
                    )}
                    data-reveal
                >
                    {data.eyebrow && (
                        <p className="mb-5 eyebrow">{data.eyebrow}</p>
                    )}
                    <RichHeading
                        as={headingAs}
                        text={data.heading}
                        className="text-4xl text-ink md:text-5xl"
                    />
                    <Prose html={data.body} className="mt-8" />
                    {data.cta_label && data.cta_url && (
                        <SiteButton
                            href={data.cta_url}
                            variant="outline"
                            className="mt-10"
                        >
                            {data.cta_label}
                        </SiteButton>
                    )}
                </div>
                {data.image && (
                    <div
                        className={cn(
                            'relative lg:col-span-7',
                            data.image_position === 'left'
                                ? 'lg:order-1'
                                : 'lg:order-2',
                        )}
                        data-reveal
                    >
                        <ResponsiveImage
                            media={data.image}
                            sizes="(min-width: 1024px) 58vw, 100vw"
                            priority={isFirst}
                            className="aspect-[4/5] w-full rounded-md md:aspect-[5/4]"
                        />
                        <div
                            aria-hidden="true"
                            className={cn(
                                'absolute -bottom-5 hidden h-24 w-24 border-b border-brass md:block',
                                data.image_position === 'left'
                                    ? '-left-5 border-l'
                                    : '-right-5 border-r',
                            )}
                        />
                    </div>
                )}
            </div>
        </section>
    );
}
