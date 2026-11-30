import { Head, Link, setLayoutProps } from '@inertiajs/react';
import { ExternalLink, Mail, Phone } from 'lucide-react';
import { AdminPage } from '@/components/admin/admin-page';
import { ConfirmDelete } from '@/components/admin/confirm-delete';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import inquiries from '@/routes/admin/inquiries';

type Inquiry = {
    id: number;
    type: string;
    name: string;
    email: string;
    phone: string | null;
    message: string | null;
    preferred_date: string | null;
    preferred_time: string | null;
    source_url: string | null;
    ip_address: string | null;
    user_agent: string | null;
    received: string;
    property: { title: string; url: string; edit_url: string } | null;
    project: { title: string; url: string } | null;
};

export default function InquiryShow({ inquiry }: { inquiry: Inquiry }) {
    setLayoutProps({
        breadcrumbs: [
            { title: 'Enquiries', href: inquiries.index() },
            { title: inquiry.name, href: inquiries.show(inquiry.id) },
        ],
    });

    const rows: [string, React.ReactNode][] = [
        ['Received', inquiry.received],
        [
            'Type',
            <Badge key="type" variant="secondary">
                {inquiry.type}
            </Badge>,
        ],
        [
            'Email',
            <a
                key="email"
                href={`mailto:${inquiry.email}`}
                className="hover:underline"
            >
                {inquiry.email}
            </a>,
        ],
        [
            'Phone',
            inquiry.phone ? (
                <a
                    key="phone"
                    href={`tel:${inquiry.phone}`}
                    className="hover:underline"
                >
                    {inquiry.phone}
                </a>
            ) : (
                '—'
            ),
        ],
        [
            'Preferred viewing',
            inquiry.preferred_date
                ? `${inquiry.preferred_date}${inquiry.preferred_time ? ` (${inquiry.preferred_time})` : ''}`
                : '—',
        ],
        [
            'Property',
            inquiry.property ? (
                <span key="property" className="flex flex-wrap gap-3">
                    <Link
                        href={inquiry.property.edit_url}
                        className="hover:underline"
                    >
                        {inquiry.property.title}
                    </Link>
                    <a
                        href={inquiry.property.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-muted-foreground hover:underline"
                    >
                        View <ExternalLink className="size-3" />
                    </a>
                </span>
            ) : (
                '—'
            ),
        ],
        [
            'Project',
            inquiry.project ? (
                <a
                    key="project"
                    href={inquiry.project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                >
                    {inquiry.project.title}
                </a>
            ) : (
                '—'
            ),
        ],
        ['Sent from page', inquiry.source_url ?? '—'],
    ];

    return (
        <AdminPage
            title={inquiry.name}
            description={`${inquiry.type} · ${inquiry.received}`}
            actions={
                <>
                    <Button asChild variant="outline">
                        <a href={`mailto:${inquiry.email}`}>
                            <Mail /> Reply by email
                        </a>
                    </Button>
                    {inquiry.phone && (
                        <Button asChild variant="outline">
                            <a href={`tel:${inquiry.phone}`}>
                                <Phone /> Call
                            </a>
                        </Button>
                    )}
                    <ConfirmDelete
                        url={inquiries.destroy.url(inquiry.id)}
                        title="Delete this enquiry?"
                        trigger={<Button variant="destructive">Delete</Button>}
                    />
                </>
            }
        >
            <Head title={`Enquiry from ${inquiry.name}`} />
            <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
                <section className="rounded-xl border bg-card p-6">
                    <h2 className="mb-4 font-semibold">Message</h2>
                    <p className="text-sm leading-relaxed whitespace-pre-line">
                        {inquiry.message || (
                            <span className="text-muted-foreground">
                                No message was included.
                            </span>
                        )}
                    </p>
                </section>
                <section className="rounded-xl border bg-card p-6">
                    <dl className="grid gap-4 text-sm">
                        {rows.map(([label, value]) => (
                            <div key={label}>
                                <dt className="text-xs tracking-wide text-muted-foreground uppercase">
                                    {label}
                                </dt>
                                <dd className="mt-1 break-words">{value}</dd>
                            </div>
                        ))}
                        <div>
                            <dt className="text-xs tracking-wide text-muted-foreground uppercase">
                                Technical
                            </dt>
                            <dd className="mt-1 text-xs break-all text-muted-foreground">
                                {inquiry.ip_address} · {inquiry.user_agent}
                            </dd>
                        </div>
                    </dl>
                </section>
            </div>
        </AdminPage>
    );
}
