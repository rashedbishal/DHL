import { EmptyState, PageHeader } from '@/components/site/page-header';
import type { LocationTile } from '@/components/site/sections/locations';
import { LocationGrid } from '@/components/site/sections/locations';
import type { SeoData } from '@/types';

type Props = {
    locations: (LocationTile & { parent: string | null })[];
    seo: SeoData;
};

export default function LocationsIndex({ locations, seo }: Props) {
    return (
        <>
            <PageHeader
                title="Explore by *location*"
                eyebrow="Neighbourhoods"
                intro="Discover the cities and neighbourhoods where we have homes available."
                breadcrumbs={seo.breadcrumbs}
            />
            <section className="container-site py-14 md:py-20">
                {locations.length > 0 ? (
                    <LocationGrid items={locations} />
                ) : (
                    <EmptyState title="No locations yet" />
                )}
            </section>
        </>
    );
}
