import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { CmsIcon } from '@/components/site/icon';
import { SectionIntro } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    cta_label: string | null;
    cta_url: string | null;
    items: {
        id: number;
        title: string;
        summary: string | null;
        icon: string | null;
        url: string;
    }[];
};

export function ServicesSection({ data, headingAs }: SectionProps<Data>) {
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
                    className="mb-14"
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
                <ServiceGrid items={data.items} />
            </div>
        </section>
    );
}

export function ServiceGrid({ items }: { items: Data['items'] }) {
    return (
        <div className="grid border-t border-l border-line sm:grid-cols-2 lg:grid-cols-4">
            {items.map((service) => (
                <article
                    key={service.id}
                    className="group relative flex flex-col border-r border-b border-line p-8 transition-colors duration-500 hover:bg-paper"
                    data-reveal
                >
                    <span className="inline-flex size-12 items-center justify-center rounded-full border border-brass/40 text-brass">
                        <CmsIcon name={service.icon} className="size-5" />
                    </span>
                    <h3 className="mt-8 font-display text-2xl text-ink">
                        <Link
                            href={service.url}
                            prefetch
                            className="after:absolute after:inset-0 after:content-['']"
                        >
                            {service.title}
                        </Link>
                    </h3>
                    {service.summary && (
                        <p className="mt-3 leading-relaxed text-stone">
                            {service.summary}
                        </p>
                    )}
                    <ArrowRight
                        className="mt-auto size-5 translate-y-6 text-ink opacity-0 transition duration-500 group-hover:translate-y-4 group-hover:opacity-100"
                        aria-hidden="true"
                        strokeWidth={1.4}
                    />
                </article>
            ))}
        </div>
    );
}
