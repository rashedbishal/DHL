import { Head, Link, router, setLayoutProps } from '@inertiajs/react';
import { Check, ExternalLink, Pencil, Plus, Search, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminPage, selectClass } from '@/components/admin/admin-page';
import { AdminPagination } from '@/components/admin/admin-pagination';
import { ConfirmDelete } from '@/components/admin/confirm-delete';
import { ExportRange } from '@/components/admin/export-range';
import { CmsIcon } from '@/components/site/icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { MediaItem, Paginated, ResourceMeta } from '@/types';

type Column = {
    key: string;
    label: string;
    type?:
        | 'text'
        | 'muted'
        | 'badge'
        | 'boolean'
        | 'number'
        | 'image'
        | 'icon'
        | 'dot';
};
type Row = {
    id: number | string;
    view_url: string | null;
    can_delete: boolean;
    can_edit?: boolean;
    action?: { label: string; url: string };
    [key: string]: unknown;
};

type Props = {
    resource: ResourceMeta;
    columns: Column[];
    filters: {
        name: string;
        label: string;
        options: { value: string | number; label: string }[];
    }[];
    query: Record<string, string>;
    rows: Paginated<Row>;
    exportUrl?: string;
};

const asText = (value: unknown): string =>
    typeof value === 'string' || typeof value === 'number' ? String(value) : '';

function Cell({ column, value }: { column: Column; value: unknown }) {
    switch (column.type) {
        case 'image':
            return (
                <div className="size-12 overflow-hidden rounded-md border bg-muted">
                    {value ? (
                        <img
                            src={(value as MediaItem).url}
                            alt=""
                            className="h-full w-full object-cover"
                        />
                    ) : null}
                </div>
            );
        case 'icon':
            return (
                <CmsIcon
                    name={value as string}
                    className="size-5 text-muted-foreground"
                />
            );
        case 'boolean':
            return value ? (
                <Check
                    className="size-4 text-emerald-700 dark:text-emerald-400"
                    aria-label="Yes"
                />
            ) : (
                <X
                    className="size-4 text-muted-foreground/50"
                    aria-label="No"
                />
            );
        case 'badge':
            return value ? (
                <Badge variant="secondary">{asText(value)}</Badge>
            ) : null;
        case 'dot':
            return value ? (
                <span
                    className="inline-block size-2 rounded-full bg-sky-500"
                    aria-label="Unread"
                />
            ) : null;
        case 'number':
            return <span className="tabular-nums">{asText(value) || '0'}</span>;
        case 'muted':
            return (
                <span className="line-clamp-1 text-muted-foreground">
                    {asText(value) || '—'}
                </span>
            );
        default:
            return (
                <span className="line-clamp-2 font-medium">
                    {asText(value) || '—'}
                </span>
            );
    }
}

export default function ResourceIndex({
    resource,
    columns,
    filters,
    query,
    rows,
    exportUrl,
}: Props) {
    const [search, setSearch] = useState(query.search ?? '');

    setLayoutProps({
        breadcrumbs: [{ title: resource.title, href: resource.routes.index }],
    });

    const visit = (params: Record<string, string>) =>
        router.get(
            resource.routes.index,
            Object.fromEntries(
                Object.entries({ ...query, ...params }).filter(
                    ([, value]) => value !== '',
                ),
            ),
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );

    function submitSearch(event: FormEvent) {
        event.preventDefault();
        visit({ search });
    }

    const rowLink = (row: Row) =>
        resource.capabilities.row_link === 'show'
            ? `${resource.routes.base}/${row.id}`
            : `${resource.routes.base}/${row.id}/edit`;

    return (
        <AdminPage
            title={resource.title}
            description={resource.description}
            actions={
                resource.capabilities.create &&
                resource.routes.create && (
                    <Button asChild>
                        <Link href={resource.routes.create}>
                            <Plus /> New {resource.singular.toLowerCase()}
                        </Link>
                    </Button>
                )
            }
        >
            <Head title={resource.title} />

            {exportUrl && <ExportRange url={exportUrl} />}

            {(rows.meta !== null || filters.length > 0) && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <form
                        onSubmit={submitSearch}
                        className="relative max-w-sm flex-1"
                    >
                        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search…"
                            className="pl-9"
                            aria-label={`Search ${resource.title.toLowerCase()}`}
                        />
                    </form>
                    {filters.map((filter) => (
                        <select
                            key={filter.name}
                            value={query[filter.name] ?? ''}
                            onChange={(event) =>
                                visit({ [filter.name]: event.target.value })
                            }
                            className={`${selectClass} sm:w-44`}
                            aria-label={filter.label}
                        >
                            <option value="">
                                All {filter.label.toLowerCase()}
                            </option>
                            {filter.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    ))}
                    {rows.meta && (
                        <span className="text-sm text-muted-foreground sm:ml-auto">
                            {rows.meta.total} total
                        </span>
                    )}
                </div>
            )}

            <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs tracking-wide text-muted-foreground uppercase">
                        <tr>
                            {columns.map((column) => (
                                <th
                                    key={column.key}
                                    scope="col"
                                    className="px-4 py-3 font-medium"
                                >
                                    {column.label}
                                </th>
                            ))}
                            <th
                                scope="col"
                                className="px-4 py-3 text-right font-medium"
                            >
                                <span className="sr-only">Actions</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.data.length === 0 && (
                            <tr>
                                <td
                                    colSpan={columns.length + 1}
                                    className="px-4 py-16 text-center text-muted-foreground"
                                >
                                    {query.search
                                        ? 'No results match your search.'
                                        : `No ${resource.title.toLowerCase()} yet.`}
                                    {resource.capabilities.create &&
                                        resource.routes.create &&
                                        !query.search && (
                                            <div className="mt-4">
                                                <Button
                                                    asChild
                                                    size="sm"
                                                    variant="outline"
                                                >
                                                    <Link
                                                        href={
                                                            resource.routes
                                                                .create
                                                        }
                                                    >
                                                        <Plus /> Add the first
                                                        one
                                                    </Link>
                                                </Button>
                                            </div>
                                        )}
                                </td>
                            </tr>
                        )}
                        {rows.data.map((row) => {
                            const editable = row.can_edit !== false;

                            return (
                                <tr
                                    key={row.id}
                                    className="transition-colors hover:bg-muted/30"
                                >
                                    {columns.map((column, index) => (
                                        <td
                                            key={column.key}
                                            className="px-4 py-3 align-middle"
                                        >
                                            {index ===
                                                columns.findIndex(
                                                    (item) =>
                                                        ![
                                                            'image',
                                                            'icon',
                                                            'dot',
                                                        ].includes(
                                                            item.type ?? '',
                                                        ),
                                                ) && editable ? (
                                                <Link
                                                    href={rowLink(row)}
                                                    className="hover:underline"
                                                >
                                                    <Cell
                                                        column={column}
                                                        value={row[column.key]}
                                                    />
                                                </Link>
                                            ) : (
                                                <Cell
                                                    column={column}
                                                    value={row[column.key]}
                                                />
                                            )}
                                        </td>
                                    ))}
                                    <td className="px-4 py-2 text-right whitespace-nowrap">
                                        {row.action && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="mr-2"
                                                onClick={() =>
                                                    router.post(
                                                        row.action!.url,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                {row.action.label}
                                            </Button>
                                        )}
                                        {row.view_url && (
                                            <Button
                                                asChild
                                                variant="ghost"
                                                size="icon"
                                                aria-label="View on website"
                                            >
                                                <a
                                                    href={row.view_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    <ExternalLink />
                                                </a>
                                            </Button>
                                        )}
                                        {editable && (
                                            <Button
                                                asChild
                                                variant="ghost"
                                                size="icon"
                                                aria-label={
                                                    resource.capabilities
                                                        .row_link === 'show'
                                                        ? 'Open'
                                                        : 'Edit'
                                                }
                                            >
                                                <Link href={rowLink(row)}>
                                                    <Pencil />
                                                </Link>
                                            </Button>
                                        )}
                                        {resource.capabilities.delete &&
                                            row.can_delete && (
                                                <ConfirmDelete
                                                    url={`${resource.routes.base}/${row.id}`}
                                                    title={`Delete this ${resource.singular.toLowerCase()}?`}
                                                />
                                            )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <AdminPagination links={rows.links} />
        </AdminPage>
    );
}
