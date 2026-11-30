import { CmsIcon } from '@/components/site/icon';
import { InquiryForm } from '@/components/site/inquiry-form';
import { PageHeader } from '@/components/site/page-header';
import { Prose } from '@/components/site/prose';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { ServiceGrid } from '@/components/site/sections/services';
import type { MediaItem, SeoData } from '@/types';

type Props = {
    service: {
        title: string;
        summary: string | null;
        icon: string | null;
        description_html: string;
        image: MediaItem | null;
    };
    others: {
        id: number;
        title: string;
        summary: string | null;
        icon: string | null;
        url: string;
    }[];
    seo: SeoData;
};

export default function ServiceShow({ service, others, seo }: Props) {
    return (
        <>
            <PageHeader
                title={service.title}
                eyebrow="Service"
                intro={service.summary}
                breadcrumbs={seo.breadcrumbs}
            >
                <span className="hidden size-20 shrink-0 items-center justify-center rounded-full border border-brass/40 text-brass md:inline-flex">
                    <CmsIcon name={service.icon} className="size-8" />
                </span>
            </PageHeader>
            <div className="container-site grid gap-14 py-14 md:py-20 lg:grid-cols-12">
                <div className="lg:col-span-7">
                    {service.image && (
                        <ResponsiveImage
                            media={service.image}
                            priority
                            sizes="(min-width: 1024px) 58vw, 100vw"
                            className="mb-12 aspect-[16/10] w-full rounded-md"
                        />
                    )}
                    <Prose html={service.description_html} />
                </div>
                <aside className="lg:col-span-5">
                    <div className="rounded-md bg-paper p-8 ring-1 ring-line md:p-10 lg:sticky lg:top-28">
                        <p className="font-display text-3xl text-ink">
                            Talk to our team
                        </p>
                        <InquiryForm type="general" compact className="mt-6" />
                    </div>
                </aside>
            </div>
            {others.length > 0 && (
                <section className="border-t border-line py-20">
                    <div className="container-site">
                        <h2 className="mb-10 font-display text-4xl text-ink">
                            Other services
                        </h2>
                        <ServiceGrid items={others} />
                    </div>
                </section>
            )}
        </>
    );
}
