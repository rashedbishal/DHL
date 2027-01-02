import { usePage } from '@inertiajs/react';
import { PageHeader } from '@/components/site/page-header';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { SiteButton } from '@/components/site/site-button';
import type { MediaItem, SeoData } from '@/types';

type Props = {
    director: {
        name: string;
        position: string;
        bio: string | null;
        full_bio: string | null;
        education: string[];
        experience: string[];
        achievements: string[];
        email: string | null;
        phone: string | null;
        linkedin_url: string | null;
        photo: MediaItem | null;
    };
};

export default function Director({ director }: Props) {
    const { seo } = usePage<{ seo: SeoData }>().props;
    const lists: [string, string[]][] = [
        ['Education', director.education],
        ['Experience', director.experience],
        ['Achievements', director.achievements],
    ];
    const contacts: [string, string | null][] = [
        ['Email', director.email && `mailto:${director.email}`],
        [
            'Call',
            director.phone && `tel:${director.phone.replace(/[^\d+]/g, '')}`,
        ],
        ['LinkedIn', director.linkedin_url],
    ];

    return (
        <>
            <PageHeader
                title={director.name}
                eyebrow={director.position}
                intro={director.bio}
                breadcrumbs={seo.breadcrumbs}
            />
            <div className="container-site grid gap-8 section-space sm:grid-cols-[1fr_2fr] md:gap-12">
                <div>
                    <ResponsiveImage
                        media={director.photo}
                        alt={director.name}
                        placeholderLabel={director.name}
                        className="practice-image-reveal aspect-[4/5] w-full rounded-md"
                    />
                    <div className="mt-6 flex flex-wrap gap-3">
                        {contacts.map(
                            ([label, href]) =>
                                href && (
                                    <SiteButton
                                        key={label}
                                        href={href}
                                        variant="outline"
                                    >
                                        {label}
                                    </SiteButton>
                                ),
                        )}
                    </div>
                </div>
                <div className="practice-reveal">
                    {director.full_bio && (
                        <p className="text-lg leading-relaxed whitespace-pre-line text-stone">
                            {director.full_bio}
                        </p>
                    )}
                    {lists.map(
                        ([title, items]) =>
                            items.length > 0 && (
                                <section key={title} className="mt-10">
                                    <h2 className="font-display text-4xl leading-none tracking-[-0.04em] text-ink">
                                        {title}
                                    </h2>
                                    <ul className="mt-4 divide-y divide-line border-t border-line">
                                        {items.map((item) => (
                                            <li key={item} className="py-3">
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ),
                    )}
                </div>
            </div>
        </>
    );
}
