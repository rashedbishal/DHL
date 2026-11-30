import { Head, setLayoutProps } from '@inertiajs/react';
import { AdminPage } from '@/components/admin/admin-page';
import type { ResourceFormProps } from '@/components/admin/resource-form';
import { ResourceForm } from '@/components/admin/resource-form';
import type { EditableSection } from '@/components/admin/section-builder';
import { SectionBuilder } from '@/components/admin/section-builder';
import type { MediaMap, OptionSources, SectionDefinition } from '@/types';

type Props = ResourceFormProps & {
    isHomepage: boolean;
    sections: EditableSection[];
    catalogue: SectionDefinition[];
    sectionSources: OptionSources;
    sectionMedia: MediaMap;
};

export default function PageForm({
    sections,
    catalogue,
    sectionSources,
    sectionMedia,
    isHomepage,
    ...props
}: Props) {
    const { resource, item } = props;
    const title = item ? item.title : 'New page';

    setLayoutProps({
        breadcrumbs: [
            { title: resource.title, href: resource.routes.index },
            {
                title,
                href: item
                    ? `${resource.routes.base}/${item.id}/edit`
                    : (resource.routes.create ?? resource.routes.index),
            },
        ],
    });

    return (
        <AdminPage
            title={isHomepage ? 'Homepage' : title}
            description={
                isHomepage
                    ? 'Everything visitors see on the homepage. Reorder, hide or add sections below.'
                    : 'Page content is made of sections.'
            }
        >
            <Head title={title} />
            <ResourceForm
                key={item?.id ?? 'new'}
                {...props}
                sources={{ ...props.sources, ...sectionSources }}
                media={{ ...props.media, ...sectionMedia }}
                extraData={{ sections }}
            >
                {(form) => (
                    <SectionBuilder
                        sections={form.data.sections as EditableSection[]}
                        catalogue={catalogue}
                        errors={form.errors as Record<string, string>}
                        onChange={(next) => form.setData('sections', next)}
                    />
                )}
            </ResourceForm>
        </AdminPage>
    );
}
