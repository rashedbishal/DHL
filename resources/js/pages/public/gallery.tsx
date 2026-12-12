import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { EmptyState, PageHeader } from '@/components/site/page-header';
import { Label } from '@/components/site/practice-ui';
import { ImageGallery } from '@/components/site/sections/gallery';
import { cn } from '@/lib/utils';
import type { MediaItem, SeoData } from '@/types';

type Gallery = {
    id: number;
    name: string;
    images: MediaItem[];
    videos: { id: number; url: string; title: string }[];
};

const chip = (active: boolean) =>
    cn(
        'rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase transition-colors',
        active ? 'border-ink bg-ink text-paper' : 'border-line text-stone',
    );

export default function GalleryPage({ galleries }: { galleries: Gallery[] }) {
    const { seo } = usePage<{ seo: SeoData }>().props;
    const [kind, setKind] = useState<'images' | 'videos'>('images');
    const [gallery, setGallery] = useState<number | null>(null);
    const shown = galleries.filter((g) => !gallery || g.id === gallery);
    const images = shown.flatMap((g) => g.images);
    const videos = shown.flatMap((g) => g.videos);

    return (
        <>
            <PageHeader title="Gallery" breadcrumbs={seo.breadcrumbs} />
            <div className="container-site py-16">
                <Label number="01" className="mb-10 md:mb-14">
                    Our work
                </Label>
                <div className="flex flex-wrap gap-2">
                    {(['images', 'videos'] as const).map((value) => (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={kind === value}
                            onClick={() => setKind(value)}
                            className={chip(kind === value)}
                        >
                            {value === 'images' ? 'Photos' : 'Videos'}
                        </button>
                    ))}
                </div>
                <div className="mt-3 mb-10 flex flex-wrap gap-2">
                    <button
                        type="button"
                        aria-pressed={!gallery}
                        onClick={() => setGallery(null)}
                        className={chip(!gallery)}
                    >
                        All
                    </button>
                    {galleries.map((g) => (
                        <button
                            key={g.id}
                            type="button"
                            aria-pressed={gallery === g.id}
                            onClick={() => setGallery(g.id)}
                            className={chip(gallery === g.id)}
                        >
                            {g.name}
                        </button>
                    ))}
                </div>
                {kind === 'images' &&
                    (images.length > 0 ? (
                        <ImageGallery images={images} />
                    ) : (
                        <EmptyState title="No photos yet" />
                    ))}
                {kind === 'videos' &&
                    (videos.length > 0 ? (
                        <ul className="grid gap-6 md:grid-cols-2">
                            {videos.map((video) => (
                                <li key={video.id}>
                                    <video
                                        controls
                                        preload="metadata"
                                        src={video.url}
                                        aria-label={video.title}
                                        className="aspect-video w-full bg-night"
                                    />
                                    <p className="mt-2 text-sm text-stone">
                                        {video.title}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState title="No videos yet" />
                    ))}
            </div>
        </>
    );
}
