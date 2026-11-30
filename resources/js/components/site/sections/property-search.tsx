import type { SearchOptions } from '@/components/site/property-search';
import { PropertySearch } from '@/components/site/property-search';
import { SectionIntro } from '@/components/site/rich-heading';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    search_options: SearchOptions;
};

export function PropertySearchSection({ data, headingAs }: SectionProps<Data>) {
    return (
        <section className="bg-sand py-20 md:py-24" data-reveal>
            <div className="container-site">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    subheading={data.subheading}
                    as={headingAs}
                    className="mb-10"
                />
                <PropertySearch options={data.search_options} />
            </div>
        </section>
    );
}
