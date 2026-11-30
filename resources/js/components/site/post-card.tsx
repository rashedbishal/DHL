import { Link } from '@inertiajs/react';
import type { PostCard as PostCardData } from '@/types';
import { ResponsiveImage } from './responsive-image';

export function PostCard({ post }: { post: PostCardData }) {
    return (
        <article className="group relative flex flex-col">
            <ResponsiveImage
                media={post.cover_image}
                alt={post.cover_image?.alt || post.title}
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                placeholderLabel={post.title}
                className="aspect-[3/2] w-full rounded-md"
                imgClassName="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
            />
            <div className="mt-5 flex items-center gap-3 text-xs tracking-wide text-stone">
                {post.category && (
                    <span className="eyebrow">{post.category.name}</span>
                )}
                {post.published_at && (
                    <time dateTime={post.published_at}>
                        {post.published_at_formatted}
                    </time>
                )}
                <span aria-hidden="true">·</span>
                <span>{post.reading_minutes} min read</span>
            </div>
            <h3 className="mt-3 font-display text-2xl leading-snug text-ink">
                <Link
                    href={post.url}
                    prefetch
                    className="after:absolute after:inset-0 after:content-['']"
                >
                    {post.title}
                </Link>
            </h3>
            <p className="mt-3 line-clamp-3 text-stone">{post.excerpt}</p>
        </article>
    );
}
