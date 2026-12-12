import { Link } from '@inertiajs/react';
import { Mail, Phone } from 'lucide-react';
import { SocialIcon } from '@/components/site/brand-icons';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { Label } from '@/components/site/practice-ui';
import { SectionIntro } from '@/components/site/rich-heading';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    items: {
        id: number;
        name: string;
        position: string;
        bio: string | null;
        email: string | null;
        phone: string | null;
        linkedin_url: string | null;
        photo: MediaItem | null;
        url?: string;
    }[];
    label?: { number: string; text: string };
};

export function TeamSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="py-20 md:py-28">
            <div className="container-site">
                {data.label && (
                    <Label
                        number={data.label.number}
                        className="mb-12 md:mb-20"
                    >
                        {data.label.text}
                    </Label>
                )}
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    subheading={data.subheading}
                    as={headingAs}
                    className="mb-14"
                />
                <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
                    {data.items.map((member) => (
                        <li key={member.id} className="practice-reveal group">
                            <ResponsiveImage
                                media={member.photo}
                                alt={member.photo?.alt || member.name}
                                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                                placeholderLabel={member.name}
                                className="practice-image-reveal aspect-[4/5] w-full rounded-md"
                                imgClassName="grayscale-[35%] transition duration-700 group-hover:grayscale-0"
                            />
                            <h3 className="mt-6 font-display text-3xl leading-none tracking-[-0.04em] text-ink">
                                {member.url ? (
                                    <Link
                                        href={member.url}
                                        className="hover:underline"
                                    >
                                        {member.name}
                                    </Link>
                                ) : (
                                    member.name
                                )}
                            </h3>
                            <p className="mt-1 text-sm tracking-wide text-stone">
                                {member.position}
                            </p>
                            {member.bio && (
                                <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-stone">
                                    {member.bio}
                                </p>
                            )}
                            <div className="mt-4 flex gap-2">
                                {member.email && (
                                    <a
                                        href={`mailto:${member.email}`}
                                        aria-label={`Email ${member.name}`}
                                        className="inline-flex size-9 items-center justify-center rounded-full border border-line text-ink hover:border-ink"
                                    >
                                        <Mail
                                            className="size-4"
                                            strokeWidth={1.5}
                                        />
                                    </a>
                                )}
                                {member.phone && (
                                    <a
                                        href={`tel:${member.phone.replace(/[^\d+]/g, '')}`}
                                        aria-label={`Call ${member.name}`}
                                        className="inline-flex size-9 items-center justify-center rounded-full border border-line text-ink hover:border-ink"
                                    >
                                        <Phone
                                            className="size-4"
                                            strokeWidth={1.5}
                                        />
                                    </a>
                                )}
                                {member.linkedin_url && (
                                    <a
                                        href={member.linkedin_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`${member.name} on LinkedIn`}
                                        className="inline-flex size-9 items-center justify-center rounded-full border border-line text-ink hover:border-ink"
                                    >
                                        <SocialIcon
                                            platform="linkedin"
                                            className="size-4"
                                        />
                                    </a>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
