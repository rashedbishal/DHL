import { SectionIntro } from '@/components/site/rich-heading';
import { VideoPlayer } from '@/components/site/video-player';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    items: {
        id: number;
        title: string;
        description: string | null;
        source: string | null;
        url: string;
        mime_type: string | null;
        thumbnail: MediaItem | null;
        external_thumbnail_url: string | null;
    }[];
};

export function VideosSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="py-20 md:py-28">
            <div className="container-site">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    subheading={data.subheading}
                    as={headingAs}
                    className="mb-12"
                />
                <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
                    {data.items.map((video) => (
                        <article key={video.id} data-reveal>
                            <VideoPlayer
                                title={video.title}
                                source={video.source}
                                url={video.url}
                                mimeType={video.mime_type}
                                poster={video.thumbnail}
                                externalPosterUrl={video.external_thumbnail_url}
                            />
                            <h3 className="mt-5 font-display text-2xl text-ink">
                                {video.title}
                            </h3>
                            {video.description && (
                                <p className="mt-2 text-stone">
                                    {video.description}
                                </p>
                            )}
                        </article>
                    ))}
                </div>
            </div>
        </section>
    );
}
