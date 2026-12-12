import { Head, Link, setLayoutProps } from '@inertiajs/react';
import { ArrowLeft, Download } from 'lucide-react';
import { AdminPage } from '@/components/admin/admin-page';
import { ConfirmDelete } from '@/components/admin/confirm-delete';
import { Button } from '@/components/ui/button';

type Props = {
    title: string;
    back: { title: string; url: string };
    rows: { label: string; value: string | null }[];
    body: { label: string; text: string };
    download: { label: string; url: string } | null;
    deleteUrl: string | null;
};

/** Read-only view of something a visitor sent. */
export default function Record({
    title,
    back,
    rows,
    body,
    download,
    deleteUrl,
}: Props) {
    setLayoutProps({
        breadcrumbs: [
            { title: back.title, href: back.url },
            { title, href: '#' },
        ],
    });

    return (
        <AdminPage
            title={title}
            actions={
                <>
                    <Button asChild variant="outline">
                        <Link href={back.url}>
                            <ArrowLeft /> Back
                        </Link>
                    </Button>
                    {download && (
                        <Button asChild>
                            <a href={download.url}>
                                <Download /> {download.label}
                            </a>
                        </Button>
                    )}
                    {deleteUrl && <ConfirmDelete url={deleteUrl} />}
                </>
            }
        >
            <Head title={title} />
            <dl className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2">
                {rows.map((row) => (
                    <div key={row.label}>
                        <dt className="text-sm text-muted-foreground">
                            {row.label}
                        </dt>
                        <dd className="mt-1 text-sm font-medium break-words">
                            {row.value}
                        </dd>
                    </div>
                ))}
            </dl>
            <section className="rounded-xl border bg-card p-5">
                <h2 className="text-base font-semibold">{body.label}</h2>
                <p className="mt-3 text-sm break-words whitespace-pre-line">
                    {body.text}
                </p>
            </section>
        </AdminPage>
    );
}
