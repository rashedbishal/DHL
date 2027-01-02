import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { formatPrice } from '@/lib/format-price';
import { cn } from '@/lib/utils';
import type { ProjectCard as ProjectCardData } from '@/types';
import { ResponsiveImage } from './responsive-image';

export function ProjectCard({
    project,
    className,
    large = false,
    wide = false,
}: {
    project: ProjectCardData;
    className?: string;
    large?: boolean;
    /** Panoramic proportions when a single project spans the full row. */
    wide?: boolean;
}) {
    return (
        <article
            className={cn(
                'group relative overflow-hidden bg-night text-ivory',
                className,
            )}
        >
            <ResponsiveImage
                media={project.cover_image}
                alt={project.cover_image?.alt || project.title}
                sizes={
                    large
                        ? '(min-width: 1024px) 66vw, 100vw'
                        : '(min-width: 1024px) 33vw, 100vw'
                }
                placeholderLabel={project.title}
                className={cn(
                    'w-full',
                    wide
                        ? 'aspect-[4/5] md:aspect-[21/9]'
                        : large
                          ? 'aspect-[4/5] md:aspect-[16/11]'
                          : 'aspect-[4/5]',
                )}
                imgClassName="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 md:p-8">
                <div>
                    <p className="eyebrow text-ivory/80">
                        {project.status.label}
                        {project.location ? ` · ${project.location}` : ''}
                    </p>
                    <h3 className="mt-3 font-display text-3xl leading-[0.95] tracking-[-0.04em] md:text-5xl">
                        <Link
                            href={project.url}
                            prefetch
                            className="after:absolute after:inset-0 after:content-['']"
                        >
                            {project.title}
                        </Link>
                    </h3>
                    {!!project.price && (
                        <p className="mt-3 text-ivory/80">
                            {formatPrice(project.price)}
                        </p>
                    )}
                </div>
                <span className="hidden size-12 shrink-0 items-center justify-center rounded-full border border-ivory/40 transition-colors duration-300 group-hover:bg-ivory group-hover:text-night sm:inline-flex">
                    <ArrowUpRight
                        className="size-5"
                        aria-hidden="true"
                        strokeWidth={1.5}
                    />
                </span>
            </div>
        </article>
    );
}
