import { usePage } from '@inertiajs/react';
import { PageHeader } from '@/components/site/page-header';
import { Label } from '@/components/site/practice-ui';
import { Prose } from '@/components/site/prose';
import type { SeoData } from '@/types';

export default function Legal({
    title,
    content,
    updated,
}: {
    title: string;
    content: string;
    updated: string | null;
}) {
    const { seo } = usePage<{ seo: SeoData }>().props;

    return (
        <>
            <PageHeader
                title={title}
                eyebrow={updated ? `Last updated ${updated}` : null}
                breadcrumbs={seo.breadcrumbs}
            />
            <div className="container-site py-16">
                <Label number="01" className="mb-12 md:mb-16">
                    Legal
                </Label>
                <Prose html={content} className="practice-reveal max-w-3xl" />
            </div>
        </>
    );
}
