import { Link } from '@inertiajs/react';
import { SiteBreadcrumbs } from '@/components/site/breadcrumbs';
import { PostCard } from '@/components/site/post-card';
import { Prose } from '@/components/site/prose';
import { ResponsiveImage } from '@/components/site/responsive-image';
import type { PostCard as PostCardData, SeoData } from '@/types';

type Props = {
    post: PostCardData & {
        body_html: string;
        author: string | null;
        updated_at: string | null;
    };
    related: PostCardData[];
    seo: SeoData;
};

export default function BlogShow({ post, related, seo }: Props) {
    return (
        <article>
            <header className="container-site max-w-4xl pt-10 pb-12 text-center md:pt-14">
                <SiteBreadcrumbs
                    items={seo.breadcrumbs}
                    className="mb-10 flex justify-center"
                />
                {post.category && (
                    <Link href={post.category.url} className="eyebrow">
                        {post.category.name}
                    </Link>
                )}
                <h1 className="mt-5 font-display text-4xl leading-[1.08] text-balance text-ink md:text-6xl">
                    {post.title}
                </h1>
                <p className="mt-6 text-sm tracking-wide text-stone">
                    {post.author && <>By {post.author} · </>}
                    {post.published_at && (
                        <time dateTime={post.published_at}>
                            {post.published_at_formatted}
                        </time>
                    )}{' '}
                    · {post.reading_minutes} min read
                </p>
            </header>
            {post.cover_image && (
                <div className="container-site">
                    <ResponsiveImage
                        media={post.cover_image}
                        priority
                        sizes="(min-width: 1280px) 1280px, 100vw"
                        className="aspect-[16/8] w-full rounded-md"
                    />
                </div>
            )}
            <div className="container-site max-w-3xl py-14 md:py-20">
                <Prose html={post.body_html} className="text-lg" />
            </div>
            {related.length > 0 && (
                <section className="border-t border-line bg-paper py-20">
                    <div className="container-site">
                        <h2 className="mb-12 font-display text-4xl text-ink">
                            Continue reading
                        </h2>
                        <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">
                            {related.map((item) => (
                                <PostCard key={item.id} post={item} />
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </article>
    );
}
