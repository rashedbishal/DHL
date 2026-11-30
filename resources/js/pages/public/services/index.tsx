import { EmptyState, PageHeader } from '@/components/site/page-header';
import { ServiceGrid } from '@/components/site/sections/services';
import type { MediaItem, SeoData } from '@/types';

type Props = {
    services: {
        id: number;
        title: string;
        summary: string | null;
        icon: string | null;
        url: string;
        image: MediaItem | null;
    }[];
    seo: SeoData;
};

export default function ServicesIndex({ services, seo }: Props) {
    return (
        <>
            <PageHeader
                title="Our *services*"
                eyebrow="What we do"
                breadcrumbs={seo.breadcrumbs}
            />
            <section className="container-site py-14 md:py-20">
                {services.length > 0 ? (
                    <ServiceGrid items={services} />
                ) : (
                    <EmptyState title="No services published yet" />
                )}
            </section>
        </>
    );
}
