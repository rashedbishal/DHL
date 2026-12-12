import { usePage } from '@inertiajs/react';
import { PageHeader } from '@/components/site/page-header';
import { TeamSection } from '@/components/site/sections/team';
import type { MediaItem, SeoData } from '@/types';

type Director = {
    id: number;
    name: string;
    position: string;
    bio: string | null;
    email: string | null;
    phone: string | null;
    linkedin_url: string | null;
    photo: MediaItem | null;
};

export default function Directors({
    headline,
    intro,
    directors,
}: {
    headline: string;
    intro: string | null;
    directors: Director[];
}) {
    const { seo } = usePage<{ seo: SeoData }>().props;

    return (
        <>
            <PageHeader
                title={headline}
                intro={intro}
                breadcrumbs={seo.breadcrumbs}
            />
            <TeamSection
                headingAs="h2"
                isFirst={false}
                data={{
                    eyebrow: null,
                    heading: null,
                    subheading: null,
                    items: directors.map((director) => ({
                        ...director,
                        url: `/directors/${director.id}`,
                    })),
                }}
            />
        </>
    );
}
