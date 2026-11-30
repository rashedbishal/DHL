import { PostCard } from '@/components/site/post-card';
import { SectionIntro } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import type { PostCard as PostCardData } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    cta_label: string | null;
    cta_url: string | null;
    items: PostCardData[];
};

export function BlogSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="py-20 md:py-28">
            <div className="container-site">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    as={headingAs}
                    className="mb-12"
                >
                    {data.cta_label && data.cta_url && (
                        <SiteButton
                            href={data.cta_url}
                            variant="link"
                            className="shrink-0"
                        >
                            {data.cta_label}
                        </SiteButton>
                    )}
                </SectionIntro>
                <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
                    {data.items.map((post) => (
                        <div key={post.id} data-reveal>
                            <PostCard post={post} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
