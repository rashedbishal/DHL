import { usePage } from '@inertiajs/react';
import { PageHeader } from '@/components/site/page-header';
import { SectionRenderer } from '@/components/site/sections';
import type { SeoData, Section } from '@/types';

type Props = {
    page: { title: string; is_homepage: boolean; overlay_header: boolean };
    sections: Section[];
    seo: SeoData;
};

const SELF_TITLED = ['hero', 'image_text', 'contact', 'rich_text'];

export default function CmsPage({ page, sections, seo }: Props) {
    const { site } = usePage().props;
    const first = sections[0]?.type;
    const showHeader = !page.is_homepage && !SELF_TITLED.includes(first ?? '');
    const needsHiddenTitle = page.is_homepage && first !== 'hero';

    return (
        <>
            {needsHiddenTitle && <h1 className="sr-only">{site.name}</h1>}
            {showHeader && (
                <PageHeader title={page.title} breadcrumbs={seo.breadcrumbs} />
            )}
            <SectionRenderer
                sections={sections}
                titleRenderedByPage={showHeader || needsHiddenTitle}
            />
            {sections.length === 0 && !page.is_homepage && (
                <div className="container-site py-24 text-stone">
                    This page has no content yet.
                </div>
            )}
        </>
    );
}
