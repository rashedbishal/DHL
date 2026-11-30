import { EmptyState, PageHeader } from '@/components/site/page-header';
import { SitePagination } from '@/components/site/pagination';
import { ProjectCard } from '@/components/site/project-card';
import type {
    Paginated,
    ProjectCard as ProjectCardData,
    SeoData,
} from '@/types';

export default function ProjectsIndex({
    projects,
    seo,
}: {
    projects: Paginated<ProjectCardData>;
    seo: SeoData;
}) {
    return (
        <>
            <PageHeader
                title="Projects & *developments*"
                eyebrow="Developments"
                breadcrumbs={seo.breadcrumbs}
            />
            <section className="container-site py-14 md:py-20">
                {projects.data.length > 0 ? (
                    <div className="grid gap-6 md:grid-cols-2">
                        {projects.data.map((project) => (
                            <ProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                ) : (
                    <EmptyState title="No projects published yet" />
                )}
                <SitePagination links={projects.links} className="mt-16" />
            </section>
        </>
    );
}
