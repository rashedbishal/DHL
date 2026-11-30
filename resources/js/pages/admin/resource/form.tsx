import { Head, setLayoutProps } from '@inertiajs/react';
import { AdminPage } from '@/components/admin/admin-page';
import type { ResourceFormProps } from '@/components/admin/resource-form';
import { ResourceForm } from '@/components/admin/resource-form';

export default function ResourceFormPage(props: ResourceFormProps) {
    const { resource, item } = props;
    const title = item ? item.title : `New ${resource.singular.toLowerCase()}`;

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
            title={title}
            description={
                item
                    ? `Edit ${resource.singular.toLowerCase()}`
                    : resource.description
            }
        >
            <Head title={title} />
            <ResourceForm key={item?.id ?? 'new'} {...props} />
        </AdminPage>
    );
}
