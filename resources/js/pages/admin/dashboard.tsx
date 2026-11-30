import { Head, Link } from '@inertiajs/react';
import { FileText, Inbox, Plus, Settings2, Upload } from 'lucide-react';
import { AdminPage } from '@/components/admin/admin-page';
import { MediaThumb } from '@/components/admin/media-picker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import inquiries from '@/routes/admin/inquiries';
import media from '@/routes/admin/media';
import pages from '@/routes/admin/pages';
import properties from '@/routes/admin/properties';
import settings from '@/routes/admin/settings';
import type { MediaItem } from '@/types';

type Props = {
    stats: Record<
        | 'properties'
        | 'published'
        | 'featured'
        | 'for_sale'
        | 'for_rent'
        | 'projects'
        | 'posts'
        | 'unread_inquiries'
        | 'inquiries_30_days',
        number
    >;
    recentInquiries: {
        id: number;
        name: string;
        type: string;
        property: string | null;
        unread: boolean;
        received: string;
    }[];
    recentProperties: {
        id: number;
        title: string;
        location: string;
        listing_type: string;
        is_published: boolean;
        thumbnail: MediaItem | null;
    }[];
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

export default function Dashboard({
    stats,
    recentInquiries,
    recentProperties,
}: Props) {
    return (
        <AdminPage
            title="Dashboard"
            description="An overview of your listings and enquiries."
            actions={
                <>
                    <Button asChild variant="outline">
                        <Link href={media.index()}>
                            <Upload /> Upload media
                        </Link>
                    </Button>
                    <Button asChild>
                        <Link href={properties.create()}>
                            <Plus /> Add property
                        </Link>
                    </Button>
                </>
            }
        >
            <Head title="Dashboard" />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat
                    label="Properties"
                    value={stats.properties}
                    hint={`${stats.published} published · ${stats.featured} featured`}
                />
                <Stat
                    label="For sale / for rent"
                    value={stats.for_sale + stats.for_rent}
                    hint={`${stats.for_sale} for sale · ${stats.for_rent} for rent`}
                />
                <Stat
                    label="Unread enquiries"
                    value={stats.unread_inquiries}
                    hint={`${stats.inquiries_30_days} in the last 30 days`}
                />
                <Stat
                    label="Projects & articles"
                    value={stats.projects + stats.posts}
                    hint={`${stats.projects} projects · ${stats.posts} articles`}
                />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border bg-card">
                    <div className="flex items-center justify-between border-b p-5">
                        <h2 className="font-semibold">Recent enquiries</h2>
                        <Link
                            href={inquiries.index()}
                            className="text-sm text-muted-foreground hover:underline"
                        >
                            View all
                        </Link>
                    </div>
                    {recentInquiries.length === 0 ? (
                        <p className="p-8 text-center text-sm text-muted-foreground">
                            No enquiries yet. They will appear here as soon as
                            visitors get in touch.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {recentInquiries.map((inquiry) => (
                                <li key={inquiry.id}>
                                    <Link
                                        href={inquiries.show(inquiry.id)}
                                        className="flex items-center gap-3 px-5 py-3 hover:bg-muted/40"
                                    >
                                        <span
                                            className={`size-2 shrink-0 rounded-full ${inquiry.unread ? 'bg-sky-500' : 'bg-transparent'}`}
                                            aria-label={
                                                inquiry.unread
                                                    ? 'Unread'
                                                    : undefined
                                            }
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium">
                                                {inquiry.name}
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                {inquiry.property ??
                                                    inquiry.type}
                                            </span>
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {inquiry.received}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="rounded-xl border bg-card">
                    <div className="flex items-center justify-between border-b p-5">
                        <h2 className="font-semibold">
                            Recently added properties
                        </h2>
                        <Link
                            href={properties.index()}
                            className="text-sm text-muted-foreground hover:underline"
                        >
                            View all
                        </Link>
                    </div>
                    {recentProperties.length === 0 ? (
                        <p className="p-8 text-center text-sm text-muted-foreground">
                            No properties yet.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {recentProperties.map((property) => (
                                <li key={property.id}>
                                    <Link
                                        href={properties.edit(property.id)}
                                        className="flex items-center gap-3 px-5 py-3 hover:bg-muted/40"
                                    >
                                        <span className="size-11 shrink-0 overflow-hidden rounded-md border bg-muted">
                                            {property.thumbnail && (
                                                <MediaThumb
                                                    media={property.thumbnail}
                                                />
                                            )}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium">
                                                {property.title}
                                            </span>
                                            <span className="block truncate text-xs text-muted-foreground">
                                                {property.location} ·{' '}
                                                {property.listing_type}
                                            </span>
                                        </span>
                                        {!property.is_published && (
                                            <Badge variant="outline">
                                                Draft
                                            </Badge>
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            <section className="grid gap-3 sm:grid-cols-3">
                {[
                    {
                        href: pages.index(),
                        icon: FileText,
                        label: 'Edit pages & homepage',
                    },
                    {
                        href: inquiries.index(),
                        icon: Inbox,
                        label: 'Review enquiries',
                    },
                    {
                        href: settings.edit(),
                        icon: Settings2,
                        label: 'Website settings',
                    },
                ].map(({ href, icon: Icon, label }) => (
                    <Link
                        key={label}
                        href={href}
                        className="flex items-center gap-3 rounded-xl border bg-card p-4 text-sm font-medium hover:bg-muted/40"
                    >
                        <Icon className="size-4 text-muted-foreground" />
                        {label}
                    </Link>
                ))}
            </section>
        </AdminPage>
    );
}

Dashboard.layout = { breadcrumbs: [{ title: 'Dashboard', href: dashboard() }] };
