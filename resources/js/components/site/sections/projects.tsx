import { ProjectCard } from '@/components/site/project-card';
import { SectionIntro } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
import { cn } from '@/lib/utils';
import type { ProjectCard as ProjectCardData } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    cta_label: string | null;
    cta_url: string | null;
    items: ProjectCardData[];
};

export function ProjectsSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    const [first, ...rest] = data.items;

    return (
        <section className="bg-paper py-20 md:py-28">
            <div className="container-site">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    subheading={data.subheading}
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
                <div
                    className={cn(
                        'grid gap-6',
                        rest.length > 0 && 'lg:grid-cols-3',
                    )}
                >
                    <div
                        className={cn(
                            rest.length > 0 && 'lg:col-span-2 lg:row-span-2',
                        )}
                        data-reveal
                    >
                        <ProjectCard
                            project={first}
                            large
                            wide={rest.length === 0}
                            className="h-full [&>div:first-child]:h-full"
                        />
                    </div>
                    {rest.map((project) => (
                        <div key={project.id} data-reveal>
                            <ProjectCard project={project} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
