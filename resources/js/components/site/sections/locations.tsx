import { Link } from '@inertiajs/react';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { SectionIntro } from '@/components/site/rich-heading';
import { cn } from '@/lib/utils';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

export type LocationTile = {
    id: number;
    name: string;
    url: string;
    properties_count: number;
    image: MediaItem | null;
};

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    items: LocationTile[];
};

export function LocationsSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="py-20 md:py-28">
            <div className="container-site">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    subheading={data.subheading}
                    as={headingAs}
                    className="mb-12"
                />
                <LocationGrid items={data.items} />
            </div>
        </section>
    );
}

export function LocationGrid({ items }: { items: LocationTile[] }) {
    // A large lead tile only when the remaining tiles fill complete rows of four.
    const featureFirst = items.length >= 5 && (items.length - 5) % 4 === 0;

    return (
        <ul className="grid auto-rows-[15rem] gap-4 sm:grid-cols-2 lg:auto-rows-[17rem] lg:grid-cols-4">
            {items.map((location, index) => {
                const isLead = index === 0 && featureFirst;

                return (
                    <li
                        key={location.id}
                        className={cn(
                            'group relative overflow-hidden rounded-md bg-ink',
                            isLead && 'sm:col-span-2 sm:row-span-2',
                        )}
                        data-reveal
                    >
                        <ResponsiveImage
                            media={location.image}
                            alt={location.image?.alt || location.name}
                            sizes={
                                isLead
                                    ? '(min-width: 1024px) 50vw, 100vw'
                                    : '(min-width: 1024px) 25vw, 50vw'
                            }
                            placeholderLabel={location.name}
                            className="absolute inset-0 h-full w-full"
                            imgClassName="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-6 text-paper">
                            <h3
                                className={cn(
                                    'font-display leading-none',
                                    isLead
                                        ? 'text-4xl md:text-5xl'
                                        : 'text-3xl',
                                )}
                            >
                                <Link
                                    href={location.url}
                                    prefetch
                                    className="after:absolute after:inset-0 after:content-['']"
                                >
                                    {location.name}
                                </Link>
                            </h3>
                            <p className="mt-2 text-sm text-paper/75">
                                {location.properties_count}{' '}
                                {location.properties_count === 1
                                    ? 'property'
                                    : 'properties'}
                            </p>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
