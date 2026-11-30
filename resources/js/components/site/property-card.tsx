import { Link } from '@inertiajs/react';
import { Bath, BedDouble, MapPin, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PropertyCard as PropertyCardData } from '@/types';
import { ResponsiveImage } from './responsive-image';

export function PropertyCard({
    property,
    className,
    sizes = '(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw',
}: {
    property: PropertyCardData;
    className?: string;
    sizes?: string;
}) {
    const unavailable = property.status.value !== 'available';

    return (
        <article className={cn('group relative flex flex-col', className)}>
            <div className="relative overflow-hidden rounded-md">
                <ResponsiveImage
                    media={property.thumbnail}
                    alt={property.thumbnail?.alt || property.title}
                    sizes={sizes}
                    placeholderLabel={property.title}
                    className="aspect-[4/3] w-full"
                    imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                />
                <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap gap-2 p-4">
                    <span className="rounded-full bg-paper/95 px-3 py-1 text-[0.68rem] font-semibold tracking-[0.14em] text-ink uppercase">
                        {property.listing_type.label}
                    </span>
                    {unavailable && (
                        <span className="rounded-full bg-ink/90 px-3 py-1 text-[0.68rem] font-semibold tracking-[0.14em] text-paper uppercase">
                            {property.status.label}
                        </span>
                    )}
                </div>
            </div>

            <div className="flex flex-1 flex-col pt-5">
                <p className="font-display text-2xl text-ink">
                    {property.price_formatted ?? (
                        <span className="text-xl text-stone italic">
                            Price on request
                        </span>
                    )}
                </p>
                <h3 className="mt-2 text-[1.05rem] leading-snug font-medium text-ink">
                    <Link
                        href={property.url}
                        prefetch
                        className="after:absolute after:inset-0 after:content-['']"
                    >
                        {property.title}
                    </Link>
                </h3>
                {property.location && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-stone">
                        <MapPin
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                            strokeWidth={1.5}
                        />
                        {property.location}
                    </p>
                )}
                <PropertySpecs property={property} className="mt-auto pt-5" />
            </div>
        </article>
    );
}

export function PropertySpecs({
    property,
    className,
}: {
    property: PropertyCardData;
    className?: string;
}) {
    const specs = [
        property.bedrooms !== null && {
            icon: BedDouble,
            label: `${property.bedrooms} ${property.bedrooms === 1 ? 'bed' : 'beds'}`,
        },
        property.bathrooms !== null && {
            icon: Bath,
            label: `${property.bathrooms} ${property.bathrooms === 1 ? 'bath' : 'baths'}`,
        },
        property.area !== null && {
            icon: Maximize2,
            label: `${property.area} ${property.area_unit}`,
        },
    ].filter(Boolean) as { icon: typeof Bath; label: string }[];

    if (specs.length === 0) {
        return null;
    }

    return (
        <ul
            className={cn(
                'flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-sm text-ink/80',
                className,
            )}
        >
            {specs.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                    <Icon
                        className="size-4 text-brass"
                        aria-hidden="true"
                        strokeWidth={1.4}
                    />
                    {label}
                </li>
            ))}
        </ul>
    );
}
