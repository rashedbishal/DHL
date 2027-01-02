import { Link, usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, PageHeader } from '@/components/site/page-header';
import { Label } from '@/components/site/practice-ui';
import { ProjectCard } from '@/components/site/project-card';
import { cn } from '@/lib/utils';
import type { ProjectCard as ProjectCardData, SeoData } from '@/types';

type Props = {
    tab: 'all' | 'upcoming' | 'ongoing' | 'handover';
    projects: ProjectCardData[];
    locations: { id: number; name: string }[];
};

const TABS = [
    { key: 'all', label: 'All', url: '/properties', title: 'Properties' },
    {
        key: 'upcoming',
        label: 'Upcoming',
        url: '/upcoming',
        title: 'Upcoming projects',
    },
    {
        key: 'ongoing',
        label: 'Ongoing',
        url: '/ongoing',
        title: 'Ongoing projects',
    },
    {
        key: 'handover',
        label: 'Handover',
        url: '/handover',
        title: 'Handed-over projects',
    },
] as const;

export default function Projects({ tab, projects, locations }: Props) {
    const { seo } = usePage<{ seo: SeoData }>().props;
    const { url } = usePage();
    const [search, setSearch] = useState('');
    // Set by the home page search.
    const [location, setLocation] = useState(
        () => new URLSearchParams(url.split('?')[1]).get('location') ?? '',
    );

    const term = search.trim().toLowerCase();
    const shown = projects.filter(
        (project) =>
            (tab === 'all' || project.status.value === tab) &&
            (!location || String(project.location_id) === location) &&
            (!term ||
                project.title.toLowerCase().includes(term) ||
                (project.address ?? '').toLowerCase().includes(term)),
    );
    const chosen = locations.find((l) => String(l.id) === location);

    return (
        <>
            <PageHeader
                title={TABS.find((t) => t.key === tab)!.title}
                breadcrumbs={seo.breadcrumbs}
            />
            <div className="container-site py-14">
                <Label number="01" className="mb-10 md:mb-14">
                    Browse projects
                </Label>
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <nav
                        aria-label="Project type"
                        className="flex flex-wrap gap-2"
                    >
                        {TABS.map((item) => (
                            <Link
                                key={item.key}
                                href={item.url}
                                preserveScroll
                                aria-current={
                                    tab === item.key ? 'page' : undefined
                                }
                                className={cn(
                                    'rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase transition-colors',
                                    tab === item.key
                                        ? 'border-ink bg-ink text-paper'
                                        : 'border-line text-stone',
                                )}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                    <input
                        type="search"
                        aria-label="Search location or property"
                        placeholder="Search location or property…"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="h-11 w-full border-b border-line bg-transparent outline-none focus:border-ink md:max-w-xs"
                    />
                </div>
                {chosen && (
                    <button
                        type="button"
                        onClick={() => setLocation('')}
                        className="mt-6 inline-flex items-center gap-2 rounded-full bg-band px-4 py-2 text-sm ring-1 ring-line"
                    >
                        Location: {chosen.name}
                        <X className="size-4" aria-label="Clear location" />
                    </button>
                )}
                {shown.length === 0 ? (
                    <div className="mt-10">
                        <EmptyState
                            title="No properties found"
                            body="Try another search or project type."
                        />
                    </div>
                ) : (
                    <ul className="mt-10 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
                        {shown.map((project) => (
                            <li key={project.id}>
                                <ProjectCard project={project} />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}
