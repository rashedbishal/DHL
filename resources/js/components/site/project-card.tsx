import { Link } from '@inertiajs/react';
import { formatPrice } from '@/lib/format-price';
import { cn } from '@/lib/utils';
import type { ProjectCard as ProjectCardData } from '@/types';
import { ResponsiveImage } from './responsive-image';

/** The photo stays uncovered, so the whole building shows; the text sits below it. */
export function ProjectCard({
    project,
    className,
}: {
    project: ProjectCardData;
    className?: string;
}) {
    return (
        <article
            className={cn(
                'group relative flex h-full flex-col bg-band text-ivory has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ivory',
                className,
            )}
        >
            <ResponsiveImage
                media={project.cover_image}
                alt=""
                sizes="(min-width: 1024px) 33vw, 50vw"
                placeholderLabel={project.title}
                className="aspect-photo w-full"
                imgClassName="object-[50%_30%]"
            />
            <div className="flex flex-1 flex-col p-3 pb-4 md:p-6">
                <p className="text-xs text-ivory/70 md:text-sm">
                    {project.status.label}
                    {project.location ? `, ${project.location}` : ''}
                </p>
                <h3 className="mt-1.5 font-display text-[1.35rem] leading-[1.05] text-balance md:mt-2 md:text-4xl">
                    <Link
                        href={project.url}
                        prefetch
                        className="outline-none after:absolute after:inset-0 after:content-['']"
                    >
                        {project.title}
                    </Link>
                </h3>
                {!!project.price && (
                    <p className="mt-2 text-sm text-ivory/80 md:text-base">
                        {formatPrice(project.price)}
                    </p>
                )}
                <span
                    aria-hidden="true"
                    className="mt-auto pt-4 text-[0.8rem] md:pt-6 md:text-sm"
                >
                    <span className="underline decoration-ivory/40 underline-offset-[6px] transition-colors group-hover:decoration-ivory">
                        View project
                    </span>
                </span>
            </div>
        </article>
    );
}
