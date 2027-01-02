import { ProjectCard } from '@/components/site/project-card';
import { SectionIntro } from '@/components/site/rich-heading';
import { SiteButton } from '@/components/site/site-button';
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

    return (
        <section className="bg-band py-20 md:py-28">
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
                <div className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
                    {data.items.map((project) => (
                        <div key={project.id} data-reveal>
                            <ProjectCard project={project} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
