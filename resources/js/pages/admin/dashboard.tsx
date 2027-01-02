import { Head } from '@inertiajs/react';
import { AdminPage } from '@/components/admin/admin-page';
import { dashboard } from '@/routes';

type Props = {
    stats: Record<
        | 'projects'
        | 'featured'
        | 'to_confirm'
        | 'enquiries'
        | 'enquiries_30_days'
        | 'applications'
        | 'applications_30_days',
        number
    >;
};

function Stat({
    label,
    value,
    hint,
}: {
    label: string;
    value: number;
    hint?: string;
}) {
    return (
        <div className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{value}</p>
            {hint && (
                <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
            )}
        </div>
    );
}

export default function Dashboard({ stats }: Props) {
    return (
        <AdminPage
            title="Dashboard"
            description="An overview of your projects and enquiries."
        >
            <Head title="Dashboard" />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Stat
                    label="Projects"
                    value={stats.projects}
                    hint={`${stats.featured} featured`}
                />
                <Stat
                    label="To confirm"
                    value={stats.to_confirm}
                    hint="Waiting for the client"
                />
                <Stat
                    label="Enquiries"
                    value={stats.enquiries}
                    hint={`${stats.enquiries_30_days} in the last 30 days`}
                />
                <Stat
                    label="Job applications"
                    value={stats.applications}
                    hint={`${stats.applications_30_days} in the last 30 days`}
                />
            </div>
        </AdminPage>
    );
}

Dashboard.layout = { breadcrumbs: [{ title: 'Dashboard', href: dashboard() }] };
