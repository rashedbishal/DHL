import { usePage } from '@inertiajs/react';
import { PageHeader } from '@/components/site/page-header';
import { ResponsiveImage } from '@/components/site/responsive-image';
import type { MediaItem, SeoData } from '@/types';

type Props = {
    md: {
        name: string;
        title: string;
        photo: MediaItem | null;
        heading: string;
        greeting: string;
        body: string;
        signoff: string;
    };
};

export default function ManagingDirector({ md }: Props) {
    const { seo } = usePage<{ seo: SeoData }>().props;

    return (
        <>
            <PageHeader
                title={md.heading || 'Message from the Managing Director'}
                breadcrumbs={seo.breadcrumbs}
            />
            <div className="container-site grid gap-8 section-space sm:grid-cols-[1fr_2fr] md:gap-12">
                <figure>
                    <ResponsiveImage
                        media={md.photo}
                        alt={md.name || md.title}
                        placeholderLabel={md.name || md.title}
                        className="practice-image-reveal aspect-[4/5] w-full rounded-md"
                    />
                    <figcaption className="mt-4">
                        {md.name && (
                            <span className="block font-display text-3xl tracking-[-0.04em] text-ink">
                                {md.name}
                            </span>
                        )}
                        <span className="text-sm text-stone">{md.title}</span>
                    </figcaption>
                </figure>
                <div className="practice-reveal max-w-2xl text-lg leading-relaxed text-stone">
                    {md.greeting && <p className="text-ink">{md.greeting}</p>}
                    <p className="mt-6 whitespace-pre-line">
                        {md.body || 'The message will be published here soon.'}
                    </p>
                    {md.signoff && (
                        <p className="mt-8 font-display text-2xl whitespace-pre-line text-ink">
                            {md.signoff}
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}
