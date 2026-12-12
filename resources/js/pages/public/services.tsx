import { usePage } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { CmsIcon } from '@/components/site/icon';
import { PageHeader } from '@/components/site/page-header';
import { SectionIntro } from '@/components/site/rich-heading';
import { CtaSection } from '@/components/site/sections/cta';
import type { SeoData } from '@/types';

type Service = { icon?: string; title: string; description: string };

type Props = {
    content: {
        headline?: string;
        intro?: string;
        main_services?: (Service & { features: string[] })[];
        additional_heading?: string;
        additional_intro?: string;
        additional_services?: Service[];
        process_heading?: string;
        process_intro?: string;
        process?: { title: string; description: string }[];
        cta_heading?: string;
        cta_text?: string;
    };
};

function Icon({ name }: { name?: string }) {
    return (
        <span className="inline-flex size-12 items-center justify-center rounded-full border border-brass/40 text-brass">
            <CmsIcon name={name} className="size-5" />
        </span>
    );
}

export default function Services({ content }: Props) {
    const { seo } = usePage<{ seo: SeoData }>().props;

    return (
        <>
            <PageHeader
                title={content.headline ?? 'Our services'}
                intro={content.intro}
                breadcrumbs={seo.breadcrumbs}
            />
            {(content.main_services?.length ?? 0) > 0 && (
                <section className="py-20 md:py-24">
                    <div className="container-site grid gap-6 lg:grid-cols-3">
                        {content.main_services!.map((service, index) => (
                            <article
                                key={index}
                                className="rounded-md bg-paper p-8 ring-1 ring-line"
                                data-reveal
                            >
                                <Icon name={service.icon} />
                                <h2 className="mt-6 font-display text-3xl text-ink">
                                    {service.title}
                                </h2>
                                <p className="mt-3 leading-relaxed text-stone">
                                    {service.description}
                                </p>
                                <ul className="mt-6 space-y-2">
                                    {service.features.map((feature) => (
                                        <li
                                            key={feature}
                                            className="flex gap-3 text-sm text-ink"
                                        >
                                            <Check
                                                className="mt-0.5 size-4 shrink-0 text-brass"
                                                aria-hidden="true"
                                            />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        ))}
                    </div>
                </section>
            )}
            {(content.additional_services?.length ?? 0) > 0 && (
                <section className="bg-sand py-20 md:py-28">
                    <div className="container-site">
                        <SectionIntro
                            heading={content.additional_heading}
                            subheading={content.additional_intro}
                            className="mb-14"
                        />
                        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                            {content.additional_services!.map(
                                (service, index) => (
                                    <article key={index} data-reveal>
                                        <Icon name={service.icon} />
                                        <h3 className="mt-5 font-display text-2xl text-ink">
                                            {service.title}
                                        </h3>
                                        <p className="mt-2 leading-relaxed text-stone">
                                            {service.description}
                                        </p>
                                    </article>
                                ),
                            )}
                        </div>
                    </div>
                </section>
            )}
            {(content.process?.length ?? 0) > 0 && (
                <section className="py-20 md:py-28">
                    <div className="container-site">
                        <SectionIntro
                            heading={content.process_heading}
                            subheading={content.process_intro}
                            className="mb-14"
                        />
                        <ol className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
                            {content.process!.map((step, index) => (
                                <li
                                    key={index}
                                    className="border-t border-ink/20 pt-6"
                                >
                                    <span className="font-display text-lg text-brass italic">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <h3 className="mt-4 font-display text-2xl text-ink">
                                        {step.title}
                                    </h3>
                                    <p className="mt-3 leading-relaxed text-stone">
                                        {step.description}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>
            )}
            {content.cta_heading && (
                <CtaSection
                    headingAs="h2"
                    isFirst={false}
                    data={{
                        heading: content.cta_heading,
                        body: content.cta_text ?? null,
                        background_image: null,
                        primary_cta_label: 'Schedule consultation',
                        primary_cta_url: '/contact',
                        secondary_cta_label: 'View properties',
                        secondary_cta_url: '/properties',
                    }}
                />
            )}
        </>
    );
}
