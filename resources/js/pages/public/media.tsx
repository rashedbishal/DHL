import { usePage } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { EmptyState, PageHeader } from '@/components/site/page-header';
import { Label } from '@/components/site/practice-ui';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { cn } from '@/lib/utils';
import type { MediaItem, SeoData } from '@/types';

type Article = {
    id: number;
    title: string;
    type: string;
    url: string;
    featured: boolean;
    date: string;
    image: MediaItem | null;
};

function ArticleCard({
    article,
    large = false,
}: {
    article: Article;
    large?: boolean;
}) {
    return (
        <article
            className={cn(
                'practice-reveal group relative',
                large && 'grid items-center gap-8 md:grid-cols-2',
            )}
        >
            <ResponsiveImage
                media={article.image}
                placeholderLabel={article.title}
                className="practice-image-reveal aspect-[1.91/1] w-full rounded-md"
            />
            <div className={large ? '' : 'mt-4'}>
                <p className="eyebrow text-stone">
                    {article.type} · {article.date}
                </p>
                <h2
                    className={cn(
                        'mt-3 font-display leading-none tracking-[-0.04em] text-ink',
                        large ? 'text-5xl md:text-6xl' : 'text-3xl',
                    )}
                >
                    <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="after:absolute after:inset-0 after:content-['']"
                    >
                        {article.title}
                        <ArrowUpRight
                            className="ml-1 inline size-5"
                            aria-hidden="true"
                        />
                    </a>
                </h2>
            </div>
        </article>
    );
}

export default function Media({ articles }: { articles: Article[] }) {
    const { seo } = usePage<{ seo: SeoData }>().props;
    const featured = articles.find((a) => a.featured) ?? articles[0];
    const rest = articles.filter((a) => a !== featured);

    return (
        <>
            <PageHeader
                title="Media coverage"
                intro="News and press coverage."
                breadcrumbs={seo.breadcrumbs}
            />
            <div className="container-site py-16 md:py-24">
                <Label number="01" className="mb-12 md:mb-20">
                    In the press
                </Label>
                {!featured ? (
                    <EmptyState title="No coverage yet" />
                ) : (
                    <>
                        <ArticleCard article={featured} large />
                        <div className="mt-16 grid gap-10 md:grid-cols-3">
                            {rest.map((article) => (
                                <ArticleCard
                                    key={article.id}
                                    article={article}
                                />
                            ))}
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
