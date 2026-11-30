import { Head, router, setLayoutProps, useForm } from '@inertiajs/react';
import { Copy, Loader2, RefreshCw, Search, Upload } from 'lucide-react';
import type { ChangeEvent, FormEvent } from 'react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { AdminPage, selectClass } from '@/components/admin/admin-page';
import { AdminPagination } from '@/components/admin/admin-pagination';
import { ConfirmDelete } from '@/components/admin/confirm-delete';
import { MediaThumb } from '@/components/admin/media-picker';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import mediaRoutes from '@/routes/admin/media';
import type { MediaItem, Paginated } from '@/types';

type LibraryItem = MediaItem & {
    alt: string | null;
    title: string | null;
    folder: string | null;
    original_name: string;
    size: number;
    usages_count: number;
    created_at: string | null;
};

type Props = {
    media: Paginated<LibraryItem>;
    folders: string[];
    query: Record<string, string>;
    limits: Record<'image' | 'video' | 'document', number>;
};

const formatBytes = (bytes: number) =>
    bytes > 1048576
        ? `${(bytes / 1048576).toFixed(1)} MB`
        : `${Math.round(bytes / 1024)} KB`;

function DetailsDialog({
    item,
    onClose,
}: {
    item: LibraryItem;
    onClose: () => void;
}) {
    const form = useForm({
        alt: item.alt ?? '',
        title: item.title ?? '',
        folder: item.folder ?? '',
    });
    const replaceInput = useRef<HTMLInputElement>(null);
    const [replacing, setReplacing] = useState(false);

    function save(event: FormEvent) {
        event.preventDefault();
        form.patch(mediaRoutes.update.url(item.id), {
            preserveScroll: true,
            onSuccess: onClose,
        });
    }

    function replace(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        event.target.value = '';

        if (!file) {
            return;
        }

        router.post(
            mediaRoutes.replace.url(item.id),
            { file },
            {
                forceFormData: true,
                preserveScroll: true,
                onStart: () => setReplacing(true),
                onFinish: () => setReplacing(false),
                onSuccess: onClose,
                onError: (errors) =>
                    toast.error(
                        errors.file ?? 'The file could not be replaced.',
                    ),
            },
        );
    }

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="truncate pr-6">
                        {item.original_name}
                    </DialogTitle>
                    <DialogDescription>
                        {item.mime_type} · {formatBytes(item.size)}
                        {item.width && item.height
                            ? ` · ${item.width}×${item.height}px`
                            : ''}{' '}
                        · used in {item.usages_count} place
                        {item.usages_count === 1 ? '' : 's'}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 md:grid-cols-2">
                    <div className="aspect-square overflow-hidden rounded-lg border bg-muted">
                        {item.type === 'video' ? (
                            <video
                                src={item.url}
                                controls
                                className="h-full w-full object-contain"
                            />
                        ) : (
                            <MediaThumb
                                media={item}
                                className="object-contain"
                            />
                        )}
                    </div>
                    <form onSubmit={save} className="grid content-start gap-4">
                        {item.type === 'image' && (
                            <div className="grid gap-2">
                                <Label htmlFor="media-alt">Alt text</Label>
                                <Input
                                    id="media-alt"
                                    value={form.data.alt}
                                    maxLength={255}
                                    onChange={(event) =>
                                        form.setData('alt', event.target.value)
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    Describe the image for screen readers and
                                    search engines.
                                </p>
                                {form.errors.alt && (
                                    <p className="text-sm text-destructive">
                                        {form.errors.alt}
                                    </p>
                                )}
                            </div>
                        )}
                        <div className="grid gap-2">
                            <Label htmlFor="media-title">Title</Label>
                            <Input
                                id="media-title"
                                value={form.data.title}
                                maxLength={255}
                                onChange={(event) =>
                                    form.setData('title', event.target.value)
                                }
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="media-folder">Folder</Label>
                            <Input
                                id="media-folder"
                                value={form.data.folder}
                                maxLength={100}
                                onChange={(event) =>
                                    form.setData('folder', event.target.value)
                                }
                            />
                            {form.errors.folder && (
                                <p className="text-sm text-destructive">
                                    {form.errors.folder}
                                </p>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" disabled={form.processing}>
                                Save details
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    void navigator.clipboard.writeText(
                                        item.url,
                                    );
                                    toast.success('URL copied.');
                                }}
                            >
                                <Copy /> Copy URL
                            </Button>
                        </div>
                        <div className="mt-2 grid gap-2 border-t pt-4">
                            <input
                                ref={replaceInput}
                                type="file"
                                className="hidden"
                                onChange={replace}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                disabled={replacing}
                                onClick={() => replaceInput.current?.click()}
                            >
                                {replacing ? (
                                    <Loader2 className="animate-spin" />
                                ) : (
                                    <RefreshCw />
                                )}{' '}
                                Replace file
                            </Button>
                            <p className="text-xs text-muted-foreground">
                                Replacing keeps this item’s links, so every page
                                using it updates automatically.
                            </p>
                            {item.usages_count > 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    This file is in use and cannot be deleted.
                                    Remove it from the content that uses it
                                    first.
                                </p>
                            ) : (
                                <ConfirmDelete
                                    url={mediaRoutes.destroy.url(item.id)}
                                    title="Delete this file?"
                                    description="The file and all its generated sizes will be permanently removed."
                                    onDeleted={onClose}
                                    trigger={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            className="text-destructive hover:text-destructive"
                                        >
                                            Delete file
                                        </Button>
                                    }
                                />
                            )}
                        </div>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default function MediaLibrary({ media, folders, query, limits }: Props) {
    const [search, setSearch] = useState(query.search ?? '');
    const [selected, setSelected] = useState<LibraryItem | null>(null);
    const [uploading, setUploading] = useState<{
        done: number;
        total: number;
    } | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);

    setLayoutProps({
        breadcrumbs: [{ title: 'Media library', href: mediaRoutes.index() }],
    });

    const visit = (params: Record<string, string>) =>
        router.get(
            mediaRoutes.index.url(),
            Object.fromEntries(
                Object.entries({ ...query, ...params }).filter(
                    ([, value]) => value !== '',
                ),
            ),
            { preserveState: true, replace: true },
        );

    function upload(event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        let failures = 0;

        const next = (index: number) => {
            if (index >= files.length) {
                setUploading(null);
                if (failures === 0) {
                    toast.success(
                        `${files.length} file${files.length === 1 ? '' : 's'} uploaded.`,
                    );
                }
                router.reload({ only: ['media', 'folders'] });

                return;
            }

            setUploading({ done: index, total: files.length });
            router.post(
                mediaRoutes.store.url(),
                { file: files[index], folder: query.folder ?? '' },
                {
                    forceFormData: true,
                    preserveScroll: true,
                    preserveState: true,
                    onError: (errors) => {
                        failures++;
                        toast.error(
                            `${files[index].name}: ${errors.file ?? 'upload failed'}`,
                        );
                    },
                    onFinish: () => next(index + 1),
                },
            );
        };

        next(0);
    }

    return (
        <AdminPage
            title="Media library"
            description={`Images up to ${Math.round(limits.image / 1024)} MB (JPG, PNG, WebP, AVIF, GIF) are optimised into responsive WebP sizes automatically. Videos (MP4, WebM) up to ${Math.round(limits.video / 1024)} MB, PDFs up to ${Math.round(limits.document / 1024)} MB.`}
            actions={
                <>
                    <input
                        ref={fileInput}
                        type="file"
                        multiple
                        className="hidden"
                        accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,application/pdf"
                        onChange={upload}
                    />
                    <Button
                        onClick={() => fileInput.current?.click()}
                        disabled={uploading !== null}
                    >
                        {uploading ? (
                            <Loader2 className="animate-spin" />
                        ) : (
                            <Upload />
                        )}
                        {uploading
                            ? `Uploading ${uploading.done + 1}/${uploading.total}`
                            : 'Upload files'}
                    </Button>
                </>
            }
        >
            <Head title="Media library" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <form
                    className="relative max-w-sm flex-1"
                    onSubmit={(event) => {
                        event.preventDefault();
                        visit({ search });
                    }}
                >
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search files…"
                        className="pl-9"
                        aria-label="Search files"
                    />
                </form>
                <select
                    value={query.type ?? ''}
                    onChange={(event) => visit({ type: event.target.value })}
                    className={`${selectClass} sm:w-40`}
                    aria-label="File type"
                >
                    <option value="">All types</option>
                    <option value="image">Images</option>
                    <option value="video">Videos</option>
                    <option value="document">Documents</option>
                </select>
                {folders.length > 0 && (
                    <select
                        value={query.folder ?? ''}
                        onChange={(event) =>
                            visit({ folder: event.target.value })
                        }
                        className={`${selectClass} sm:w-44`}
                        aria-label="Folder"
                    >
                        <option value="">All folders</option>
                        {folders.map((folder) => (
                            <option key={folder} value={folder}>
                                {folder}
                            </option>
                        ))}
                    </select>
                )}
                {media.meta && (
                    <span className="text-sm text-muted-foreground sm:ml-auto">
                        {media.meta.total} files
                    </span>
                )}
            </div>

            {media.data.length === 0 ? (
                <div className="rounded-xl border border-dashed px-6 py-20 text-center text-sm text-muted-foreground">
                    No files found.
                </div>
            ) : (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                    {media.data.map((item) => (
                        <li key={item.id}>
                            <button
                                type="button"
                                onClick={() => setSelected(item)}
                                className="group block w-full text-left"
                            >
                                <span className="block aspect-square overflow-hidden rounded-lg border bg-muted transition group-hover:ring-2 group-hover:ring-primary/40">
                                    <MediaThumb media={item} />
                                </span>
                                <span className="mt-2 block truncate text-xs font-medium">
                                    {item.title || item.original_name}
                                </span>
                                <span className="block text-xs text-muted-foreground">
                                    {formatBytes(item.size)} ·{' '}
                                    {item.usages_count > 0
                                        ? `used ${item.usages_count}×`
                                        : 'unused'}
                                    {item.type === 'image' && !item.alt && (
                                        <span className="text-amber-600">
                                            {' '}
                                            · no alt
                                        </span>
                                    )}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <AdminPagination links={media.links} />

            {selected && (
                <DetailsDialog
                    key={selected.id}
                    item={selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </AdminPage>
    );
}
