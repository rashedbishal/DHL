import { useHttp } from '@inertiajs/react';
import { Check, FileText, Film, Loader2, Search, Upload } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import mediaRoutes from '@/routes/admin/media';
import type { MediaItem } from '@/types';

type LibraryItem = MediaItem & { original_name: string; usages_count: number };
type BrowseResponse = {
    data: LibraryItem[];
    meta: { current_page: number; last_page: number; total: number };
};

const accept: Record<string, string> = {
    image: 'image/jpeg,image/png,image/webp,image/avif,image/gif',
    video: 'video/mp4,video/webm',
    document: 'application/pdf',
};

export function MediaThumb({
    media,
    className,
}: {
    media: MediaItem;
    className?: string;
}) {
    if (media.type === 'image') {
        return (
            <img
                src={
                    media.srcset
                        ? media.srcset.split(', ')[0].split(' ')[0]
                        : media.url
                }
                alt={media.alt}
                loading="lazy"
                className={cn('h-full w-full object-cover', className)}
            />
        );
    }

    const Icon = media.type === 'video' ? Film : FileText;

    return (
        <div
            className={cn(
                'flex h-full w-full flex-col items-center justify-center gap-1 bg-muted p-2 text-center',
                className,
            )}
        >
            <Icon className="size-6 text-muted-foreground" />
            <span className="line-clamp-2 text-[0.65rem] break-all text-muted-foreground">
                {media.name}
            </span>
        </div>
    );
}

/**
 * Browse, search and upload media, then pick one or many items.
 */
export function MediaPicker({
    open,
    onOpenChange,
    type,
    multiple = false,
    onSelect,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: 'image' | 'video' | 'document';
    multiple?: boolean;
    onSelect: (items: MediaItem[]) => void;
}) {
    const [items, setItems] = useState<LibraryItem[]>([]);
    const [meta, setMeta] = useState<BrowseResponse['meta'] | null>(null);
    const [selected, setSelected] = useState<LibraryItem[]>([]);
    const [search, setSearch] = useState('');
    const fileInput = useRef<HTMLInputElement>(null);

    const browser = useHttp<Record<string, never>, BrowseResponse>({});
    const uploader = useHttp<{ file: File | null }, { data: LibraryItem }>({
        file: null,
    });

    function load(page = 1, term = search) {
        void browser.get(
            `${mediaRoutes.browse.url()}?${new URLSearchParams({ type, search: term, page: String(page) })}`,
            {
                onSuccess: (response) => {
                    setItems((current) =>
                        page === 1
                            ? response.data
                            : [...current, ...response.data],
                    );
                    setMeta(response.meta);
                },
            },
        );
    }

    useEffect(() => {
        if (open) {
            setSelected([]);
            load(1, '');
            setSearch('');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, type]);

    function upload(event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';

        const next = (index: number) => {
            if (index >= files.length) {
                return;
            }

            uploader.transform(() => ({ file: files[index] }));
            void uploader.post(mediaRoutes.store.url(), {
                headers: { Accept: 'application/json' },
                onSuccess: (response) => {
                    setItems((current) => [response.data, ...current]);
                    setSelected((current) =>
                        multiple
                            ? [...current, response.data]
                            : [response.data],
                    );
                    next(index + 1);
                },
            });
        };

        next(0);
    }

    function toggle(item: LibraryItem) {
        setSelected((current) => {
            const exists = current.some((entry) => entry.id === item.id);

            if (!multiple) {
                return exists ? [] : [item];
            }

            return exists
                ? current.filter((entry) => entry.id !== item.id)
                : [...current, item];
        });
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Media library</DialogTitle>
                    <DialogDescription>
                        Choose {multiple ? 'one or more files' : 'a file'} or
                        upload new{' '}
                        {type === 'image'
                            ? 'images'
                            : type === 'video'
                              ? 'videos'
                              : 'documents'}
                        .
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <form
                        className="relative flex-1"
                        onSubmit={(event) => {
                            event.preventDefault();
                            load(1);
                        }}
                    >
                        <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by file name or alt text"
                            className="pl-9"
                        />
                    </form>
                    <input
                        ref={fileInput}
                        type="file"
                        accept={accept[type]}
                        multiple={multiple}
                        className="hidden"
                        onChange={upload}
                    />
                    <Button
                        type="button"
                        onClick={() => fileInput.current?.click()}
                        disabled={uploader.processing}
                    >
                        {uploader.processing ? (
                            <Loader2 className="animate-spin" />
                        ) : (
                            <Upload />
                        )}
                        {uploader.processing
                            ? `Uploading ${uploader.progress?.percentage ?? 0}%`
                            : 'Upload'}
                    </Button>
                </div>
                {uploader.errors.file && (
                    <p className="text-sm text-destructive">
                        {uploader.errors.file}
                    </p>
                )}

                <div className="-mx-1 min-h-64 flex-1 overflow-y-auto px-1">
                    {items.length === 0 && !browser.processing ? (
                        <p className="py-16 text-center text-sm text-muted-foreground">
                            No files yet. Upload one to get started.
                        </p>
                    ) : (
                        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                            {items.map((item) => {
                                const isSelected = selected.some(
                                    (entry) => entry.id === item.id,
                                );

                                return (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => toggle(item)}
                                            className={cn(
                                                'relative block aspect-square w-full overflow-hidden rounded-md border-2 transition',
                                                isSelected
                                                    ? 'border-primary ring-2 ring-primary/30'
                                                    : 'border-transparent hover:border-muted-foreground/30',
                                            )}
                                            aria-pressed={isSelected}
                                            title={item.original_name}
                                        >
                                            <MediaThumb media={item} />
                                            {isSelected && (
                                                <span className="absolute top-1.5 right-1.5 inline-flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                                    <Check className="size-3" />
                                                </span>
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    {browser.processing && (
                        <div className="flex justify-center py-6">
                            <Loader2 className="size-5 animate-spin text-muted-foreground" />
                        </div>
                    )}
                    {meta &&
                        meta.current_page < meta.last_page &&
                        !browser.processing && (
                            <div className="flex justify-center py-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => load(meta.current_page + 1)}
                                >
                                    Load more
                                </Button>
                            </div>
                        )}
                </div>

                <DialogFooter className="items-center gap-2 sm:justify-between">
                    <span className="text-sm text-muted-foreground">
                        {selected.length} selected
                    </span>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={selected.length === 0}
                            onClick={() => {
                                onSelect(selected);
                                onOpenChange(false);
                            }}
                        >
                            Use{' '}
                            {selected.length > 1
                                ? `${selected.length} files`
                                : 'file'}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
