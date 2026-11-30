import { Link } from '@inertiajs/react';
import { EmptyState, PageHeader } from '@/components/site/page-header';
import { SitePagination } from '@/components/site/pagination';
import { PostCard } from '@/components/site/post-card';
import { cn } from '@/lib/utils';
import type { Paginated, PostCard as PostCardData, SeoData } from '@/types';

type Props = {
    heading: string;
    category: { name: string; description: string | null } | null;
    categories: { name: string; url: string; active: boolean }[];
    posts: Paginated<PostCardData>;
    seo: SeoData;
};

export default function BlogIndex({
    heading,
    category,
    categories,
    posts,
    seo,
}: Props) {
    return (
        <>
            <PageHeader
                title={heading}
                eyebrow="Journal"
                intro={category?.description}
                breadcrumbs={seo.breadcrumbs}
            />
            <section className="container-site py-12 md:py-16">
                {categories.length > 0 && (
                    <nav aria-label="Blog categories" className="mb-12">
                        <ul className="flex flex-wrap gap-2">
                            <li>
                                <Link
                                    href="/blog"
                                    className={cn(
                                        'inline-flex rounded-full border px-4 py-2 text-sm',
                                        !category
                                            ? 'border-ink bg-ink text-paper'
                                            : 'border-line text-ink hover:border-ink',
                                    )}
                                >
                                    All
                                </Link>
                            </li>
                            {categories.map((item) => (
                                <li key={item.url}>
                                    <Link
                                        href={item.url}
                                        className={cn(
                                            'inline-flex rounded-full border px-4 py-2 text-sm',
                                            item.active
                                                ? 'border-ink bg-ink text-paper'
                                                : 'border-line text-ink hover:border-ink',
                                        )}
                                    >
                                        {item.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
                {posts.data.length > 0 ? (
                    <div className="grid gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
                        {posts.data.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    <EmptyState title="No articles yet" />
                )}
                <SitePagination links={posts.links} className="mt-16" />
            </section>
        </>
    );
}
