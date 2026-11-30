import { Link } from '@inertiajs/react';
import { Images, MapPin } from 'lucide-react';
import { useState } from 'react';
import { SiteBreadcrumbs } from '@/components/site/breadcrumbs';
import { CmsIcon } from '@/components/site/icon';
import { InquiryForm } from '@/components/site/inquiry-form';
import { PropertyCard, PropertySpecs } from '@/components/site/property-card';
import { Prose } from '@/components/site/prose';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { ImageGallery } from '@/components/site/sections/gallery';
import { VideoPlayer } from '@/components/site/video-player';
import { cn } from '@/lib/utils';
import type {
    MediaItem,
    PropertyCard as PropertyCardData,
    PropertyDetail,
    SeoData,
} from '@/types';

type Props = {
    property: PropertyDetail;
    related: PropertyCardData[];
    seo: SeoData;
};

function Block({
    title,
    children,
    className,
}: {
    title: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section className={cn('border-t border-line py-12', className)}>
            <h2 className="mb-8 font-display text-3xl text-ink md:text-4xl">
                {title}
            </h2>
            {children}
        </section>
    );
}

export default function PropertyShow({ property, related, seo }: Props) {
    const [showGallery, setShowGallery] = useState(false);
    const photos: MediaItem[] = [property.thumbnail, ...property.images]
        .filter((media): media is MediaItem => Boolean(media))
        .filter(
            (media, index, all) =>
                all.findIndex((other) => other.id === media.id) === index,
        );
    const [main, ...others] = photos;

    const facts = [
        ['Type', property.property_type],
        ['Status', property.status.label],
        ['Bedrooms', property.bedrooms],
        ['Bathrooms', property.bathrooms],
        [
            'Floor area',
            property.area ? `${property.area} ${property.area_unit}` : null,
        ],
        [
            'Land size',
            property.land_area
                ? `${property.land_area} ${property.land_area_unit ?? ''}`
                : null,
        ],
        ['Year built', property.year_built],
        ['Reference', property.reference_code],
    ].filter(
        ([, value]) => value !== null && value !== undefined && value !== '',
    ) as [string, string | number][];

    return (
        <article>
            <div className="container-site pt-8">
                <SiteBreadcrumbs items={seo.breadcrumbs} />
            </div>

            {photos.length > 0 && (
                <div className="container-site mt-6">
                    <div className="relative grid h-[52vh] min-h-80 gap-2 overflow-hidden rounded-md md:h-[68vh] md:grid-cols-4 md:grid-rows-2">
                        <button
                            type="button"
                            onClick={() => setShowGallery(true)}
                            className="relative md:col-span-2 md:row-span-2"
                            aria-label="Open photo gallery"
                        >
                            <ResponsiveImage
                                media={main}
                                priority
                                sizes="(min-width: 768px) 50vw, 100vw"
                                alt={main.alt || property.title}
                                className="h-full w-full"
                            />
                        </button>
                        {others.slice(0, 4).map((photo) => (
                            <button
                                key={photo.id}
                                type="button"
                                onClick={() => setShowGallery(true)}
                                className="relative hidden md:block"
                                aria-label="Open photo gallery"
                            >
                                <ResponsiveImage
                                    media={photo}
                                    sizes="25vw"
                                    alt={photo.alt || property.title}
                                    className="h-full w-full"
                                />
                            </button>
                        ))}
                        {photos.length > 1 && (
                            <button
                                type="button"
                                onClick={() => setShowGallery(true)}
                                className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-full bg-paper/95 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-ink uppercase shadow"
                            >
                                <Images className="size-4" aria-hidden="true" />
                                All {photos.length} photos
                            </button>
                        )}
                    </div>
                    {showGallery && (
                        <div className="mt-6">
                            <ImageGallery images={photos} />
                        </div>
                    )}
                </div>
            )}

            <div className="container-site grid gap-12 py-12 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-8">
                    <header className="pb-10">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-ink px-3 py-1 text-[0.68rem] font-semibold tracking-[0.14em] text-paper uppercase">
                                {property.listing_type.label}
                            </span>
                            {property.property_type && (
                                <Link
                                    href={property.property_type_url}
                                    className="rounded-full border border-line px-3 py-1 text-[0.68rem] font-semibold tracking-[0.14em] text-ink uppercase hover:border-ink"
                                >
                                    {property.property_type}
                                </Link>
                            )}
                            {property.status.value !== 'available' && (
                                <span className="rounded-full bg-brass px-3 py-1 text-[0.68rem] font-semibold tracking-[0.14em] text-paper uppercase">
                                    {property.status.label}
                                </span>
                            )}
                        </div>
                        <h1 className="mt-6 font-display text-4xl leading-tight text-ink md:text-6xl">
                            {property.title}
                        </h1>
                        <p className="mt-4 flex items-start gap-2 text-stone">
                            <MapPin
                                className="mt-1 size-4 shrink-0 text-brass"
                                aria-hidden="true"
                                strokeWidth={1.5}
                            />
                            <span>
                                {property.address && <>{property.address}, </>}
                                <Link
                                    href={property.location_url}
                                    className="underline decoration-line underline-offset-4 hover:decoration-ink"
                                >
                                    {property.location_full}
                                </Link>
                            </span>
                        </p>
                        <p className="mt-8 font-display text-4xl text-ink md:text-5xl">
                            {property.price_formatted ?? (
                                <span className="text-stone italic">
                                    Price on request
                                </span>
                            )}
                        </p>
                        <PropertySpecs
                            property={property}
                            className="mt-8 text-base"
                        />
                        {property.project && (
                            <p className="mt-6 text-sm text-stone">
                                Part of{' '}
                                <Link
                                    href={property.project.url}
                                    className="text-ink underline decoration-brass underline-offset-4"
                                >
                                    {property.project.title}
                                </Link>
                            </p>
                        )}
                    </header>

                    {(property.short_description ||
                        property.description_html) && (
                        <Block title="About this property">
                            {property.short_description && (
                                <p className="mb-6 text-xl leading-relaxed text-ink">
                                    {property.short_description}
                                </p>
                            )}
                            <Prose html={property.description_html} />
                        </Block>
                    )}

                    {facts.length > 0 && (
                        <Block title="Key facts">
                            <dl className="grid gap-x-10 sm:grid-cols-2">
                                {[
                                    ...facts,
                                    ...property.specifications.map(
                                        (spec) =>
                                            [spec.label, spec.value] as [
                                                string,
                                                string,
                                            ],
                                    ),
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="flex justify-between gap-6 border-b border-line py-3.5"
                                    >
                                        <dt className="text-stone">{label}</dt>
                                        <dd className="text-right font-medium text-ink">
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </Block>
                    )}

                    {property.amenities.length > 0 && (
                        <Block title="Amenities">
                            <ul className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-3">
                                {property.amenities.map((amenity) => (
                                    <li
                                        key={amenity.name}
                                        className="flex items-center gap-3 text-ink"
                                    >
                                        <CmsIcon
                                            name={amenity.icon}
                                            className="size-5 text-brass"
                                        />
                                        {amenity.name}
                                    </li>
                                ))}
                            </ul>
                        </Block>
                    )}

                    {property.floor_plans.length > 0 && (
                        <Block title="Floor plans">
                            <div className="grid gap-10 md:grid-cols-2">
                                {property.floor_plans.map((plan) => (
                                    <figure key={plan.id}>
                                        <a
                                            href={plan.media.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="block rounded-md bg-paper p-4 ring-1 ring-line"
                                        >
                                            <ResponsiveImage
                                                media={plan.media}
                                                sizes="(min-width: 768px) 40vw, 100vw"
                                                className="aspect-[4/3] w-full"
                                                imgClassName="object-contain"
                                            />
                                        </a>
                                        <figcaption className="mt-4">
                                            <span className="font-display text-xl text-ink">
                                                {plan.title}
                                            </span>
                                            {plan.area_label && (
                                                <span className="ml-3 text-sm text-stone">
                                                    {plan.area_label}
                                                </span>
                                            )}
                                            {plan.description && (
                                                <p className="mt-2 text-sm text-stone">
                                                    {plan.description}
                                                </p>
                                            )}
                                        </figcaption>
                                    </figure>
                                ))}
                            </div>
                        </Block>
                    )}

                    {property.video && (
                        <Block title="Video tour">
                            <VideoPlayer
                                title={`${property.title} video tour`}
                                source={property.video.type}
                                url={property.video.url}
                                mimeType={property.video.mime_type}
                                poster={property.thumbnail}
                            />
                        </Block>
                    )}

                    {property.latitude !== null &&
                        property.longitude !== null && (
                            <Block title="Location">
                                <iframe
                                    src={`https://www.google.com/maps?q=${property.latitude},${property.longitude}&z=15&output=embed`}
                                    title={`Map showing ${property.title}`}
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    className="aspect-[16/9] w-full rounded-md border-0"
                                />
                            </Block>
                        )}
                </div>

                <aside className="lg:col-span-4">
                    <div className="rounded-md bg-ink p-8 text-paper lg:sticky lg:top-28">
                        <p className="eyebrow text-paper/60">Interested?</p>
                        <p className="mt-3 font-display text-3xl">
                            Arrange a private viewing
                        </p>
                        <InquiryForm
                            type="property"
                            propertyId={property.id}
                            allowViewing
                            tone="dark"
                            submitLabel="Send request"
                            compact
                            className="mt-8"
                        />
                    </div>
                </aside>
            </div>

            {related.length > 0 && (
                <section className="border-t border-line bg-paper py-20">
                    <div className="container-site">
                        <h2 className="mb-12 font-display text-4xl text-ink">
                            Similar properties
                        </h2>
                        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                            {related.map((item) => (
                                <PropertyCard key={item.id} property={item} />
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </article>
    );
}
