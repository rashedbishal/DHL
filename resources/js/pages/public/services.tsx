import { usePage } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { CmsIcon } from '@/components/site/icon';
import { PageHeader } from '@/components/site/page-header';
import { SectionIntro } from '@/components/site/rich-heading';
import { gridColumns } from '@/lib/grid-columns';
import { cn } from '@/lib/utils';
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
                <section className="section-space">
                    <div
                        className={cn(
                            'container-site grid gap-10',
                            gridColumns(content.main_services!.length),
                        )}
                    >
                        {content.main_services!.map((service, index) => (
                            <article
                                key={index}
                                className="practice-reveal border-t border-ivory/30 pt-8"
                            >
                                <Icon name={service.icon} />
                                <h2 className="mt-8 font-display text-4xl leading-none tracking-[-0.04em] text-ink">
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
                <section className="section-space">
                    <div className="container-site">
                        <SectionIntro
                            heading={content.additional_heading}
                            subheading={content.additional_intro}
                            className="mb-8 md:mb-12"
                        />
                        <div
                            className={cn(
                                'grid gap-x-10 gap-y-10',
                                gridColumns(
                                    content.additional_services!.length,
                                ),
                            )}
                        >
                            {content.additional_services!.map(
                                (service, index) => (
                                    <article
                                        key={index}
                                        className="practice-reveal"
                                    >
                                        <Icon name={service.icon} />
                                        <h3 className="mt-6 font-display text-3xl leading-none tracking-[-0.04em] text-ink">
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
                <section className="section-space">
                    <div className="container-site">
                        <SectionIntro
                            heading={content.process_heading}
                            subheading={content.process_intro}
                            className="mb-8 md:mb-12"
                        />
                        <ol
                            className={cn(
                                'grid gap-x-10 gap-y-10',
                                gridColumns(content.process!.length),
                            )}
                        >
                            {content.process!.map((step, index) => (
                                <li
                                    key={index}
                                    className="practice-reveal border-t border-line pt-6"
                                >
                                    <span className="font-display text-lg text-brass italic">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <h3 className="mt-6 font-display text-3xl leading-none tracking-[-0.04em] text-ink">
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
        </>
    );
}
