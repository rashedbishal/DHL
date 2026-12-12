import { Head, setLayoutProps } from '@inertiajs/react';
import { AdminPage } from '@/components/admin/admin-page';
import type { ResourceFormProps } from '@/components/admin/resource-form';
import { ResourceForm } from '@/components/admin/resource-form';

export default function ResourceFormPage(props: ResourceFormProps) {
    const { resource, item } = props;
    const title = item ? item.title : `New ${resource.singular.toLowerCase()}`;

    const here = item
        ? `${resource.routes.base}/${item.id}/edit`
        : (resource.routes.create ?? resource.routes.index);

    // Single screens (no list behind them) have one breadcrumb.
    setLayoutProps({
        breadcrumbs: resource.routes.index
            ? [
                  { title: resource.title, href: resource.routes.index },
                  { title, href: here ?? resource.routes.index },
              ]
            : [{ title, href: '#' }],
    });

    return (
        <AdminPage
            title={title}
            description={
                resource.description ||
                (item ? `Edit ${resource.singular.toLowerCase()}` : undefined)
            }
        >
            <Head title={title} />
            <ResourceForm key={item?.id ?? 'new'} {...props} />
        </AdminPage>
    );
}
