import { Link } from '@inertiajs/react';
import { EmptyState, PageHeader } from '@/components/site/page-header';
import { SitePagination } from '@/components/site/pagination';
import { PropertyCard } from '@/components/site/property-card';
import { SiteButton } from '@/components/site/site-button';
import type {
    MediaItem,
    Paginated,
    PropertyCard as PropertyCardData,
    SeoData,
} from '@/types';

type Props = {
    location: {
        name: string;
        full_name: string;
        type: string;
        description: string | null;
        image: MediaItem | null;
    };
    children: {
        id: number;
        name: string;
        url: string;
        properties_count: number;
    }[];
    properties: Paginated<PropertyCardData>;
    searchUrl: string;
    seo: SeoData;
};

export default function LocationShow({
    location,
    children,
    properties,
    searchUrl,
    seo,
}: Props) {
    return (
        <>
            <PageHeader
                title={`Properties in *${location.name}*`}
                eyebrow={location.full_name}
                intro={location.description}
                breadcrumbs={seo.breadcrumbs}
            >
                <SiteButton
                    href={searchUrl}
                    variant="outline"
                    className="shrink-0"
                >
                    Refine search
                </SiteButton>
            </PageHeader>

            {children.length > 0 && (
                <nav
                    aria-label={`Areas in ${location.name}`}
                    className="container-site pt-10"
                >
                    <ul className="flex flex-wrap gap-2">
                        {children.map((child) => (
                            <li key={child.id}>
                                <Link
                                    href={child.url}
                                    prefetch
                                    className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-sm text-ink hover:border-ink"
                                >
                                    {child.name}
                                    <span className="text-stone">
                                        {child.properties_count}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}

            <section className="container-site py-12 md:py-16">
                {properties.data.length > 0 ? (
                    <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                        {properties.data.map((property) => (
                            <PropertyCard
                                key={property.id}
                                property={property}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title={`No properties in ${location.name} right now`}
                        body="New listings are added regularly. Contact us and we will let you know when something suitable becomes available."
                    >
                        <SiteButton href="/contact">Contact us</SiteButton>
                    </EmptyState>
                )}
                <SitePagination links={properties.links} className="mt-16" />
            </section>
        </>
    );
}
