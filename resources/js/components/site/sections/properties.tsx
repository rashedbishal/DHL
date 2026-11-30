import { PropertyCard } from '@/components/site/property-card';
import { SectionIntro } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import type { PropertyCard as PropertyCardData } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    cta_label: string | null;
    cta_url: string | null;
    items: PropertyCardData[];
};

export function PropertiesSection({ data, headingAs }: SectionProps<Data>) {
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
                    className="mb-12 md:mb-16"
                >
                    {data.cta_label && data.cta_url && (
                        <SiteButton
                            href={data.cta_url}
                            variant="link"
                            className="shrink-0"
                        >
                            {data.cta_label}
                        </SiteButton>
                    )}
                </SectionIntro>
                <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                    {data.items.map((property) => (
                        <div key={property.id} data-reveal>
                            <PropertyCard property={property} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
