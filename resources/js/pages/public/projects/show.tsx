import { usePage } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { SiteBreadcrumbs } from '@/components/site/breadcrumbs';
import { InquiryForm } from '@/components/site/inquiry-form';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { RichHeading } from '@/components/site/rich-heading';
import type { FloorPlan } from '@/components/site/sections/floor-plans';
import { FloorPlans } from '@/components/site/sections/floor-plans';
import { ImageGallery } from '@/components/site/sections/gallery';
import { SiteButton } from '@/components/site/site-button';
import { formatPrice } from '@/lib/format-price';
import type { MediaItem, SeoData } from '@/types';

type Props = {
    project: {
        title: string;
        code: string;
        status: string;
        address: string | null;
        description: string | null;
        surroundings: string | null;
        price: number | null;
        size: string | null;
        floors: string | null;
        construction_start_date: string | null;
        handover_date: string | null;
        details: Record<string, string | null>;
        facilities: string[];
        cover_image: MediaItem | null;
        images: MediaItem[];
        plans: FloorPlan[];
        video_url: string | null;
        map_url: string | null;
        map_embeds: boolean;
    };
};

/** A bare number is square feet; anything else is shown as typed. */
const area = (value: string | null) =>
    value && /^[\d,.\s]+$/.test(value) ? `${value.trim()} sq ft` : value;

type Fact = [string, string | null];

function Facts({ title, facts }: { title: string; facts: Fact[] }) {
    const filled = facts.filter(([, value]) => value);

    if (filled.length === 0) {
        return null;
    }

    return (
        <section className="practice-reveal mt-10 md:mt-12">
            <h2 className="practice-subtitle font-display text-ink">{title}</h2>
            <dl className="mt-5 grid gap-x-8 sm:grid-cols-2">
                {filled.map(([label, value]) => (
                    <div
                        key={label}
                        className="flex justify-between gap-6 border-t border-line py-3"
                    >
                        <dt className="text-stone">{label}</dt>
                        <dd className="text-right text-ink">{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

export default function ProjectShow({ project }: Props) {
    const { seo } = usePage<{ seo: SeoData }>().props;
    const { details } = project;

    return (
        <article>
            <header className="bg-night text-ivory">
                <div className="photo-split container-site pt-6 pb-10 md:py-10">
                    <div className="photo-split-photo">
                        <ResponsiveImage
                            media={project.cover_image}
                            alt={project.title}
                            priority
                            sizes="(min-width: 640px) 44vw, 100vw"
                            className="h-full w-full"
                            imgClassName="object-[50%_30%]"
                        />
                    </div>
                    <div className="min-w-0">
                        <SiteBreadcrumbs
                            items={seo.breadcrumbs}
                            tone="light"
                            className="mb-6 md:mb-10"
                        />
                        <p className="text-sm text-ivory/80">
                            {project.status}
                        </p>
                        <RichHeading
                            as="h1"
                            text={project.title}
                            className="practice-photo-title mt-3 font-display text-ivory"
                        />
                        {project.address && (
                            <p className="mt-5 max-w-xl text-lg text-ivory/80">
                                {project.address}
                            </p>
                        )}
                        {!!project.price && (
                            <p className="mt-4 text-xl">
                                {formatPrice(project.price)}
                            </p>
                        )}
                        <SiteButton href="#enquire" className="mt-8">
                            Enquire
                        </SiteButton>
                    </div>
                </div>
            </header>

            <div className="container-site grid gap-12 section-space lg:grid-cols-[2fr_1fr] lg:gap-16">
                <div className="min-w-0">
                    {project.description && (
                        <p className="text-lg leading-relaxed whitespace-pre-line text-stone">
                            {project.description}
                        </p>
                    )}
                    <p className="mt-4 text-sm text-stone">
                        Project ID: {project.code}
                    </p>

                    <Facts
                        title="At a glance"
                        facts={[
                            ['Price', formatPrice(project.price)],
                            ['Size', project.size],
                            ['Floors', project.floors],
                            [
                                'Construction start',
                                project.construction_start_date,
                            ],
                            ['Handover', project.handover_date || 'TBA'],
                        ]}
                    />
                    <Facts
                        title="Unit details"
                        facts={[
                            ['Apartment size', area(details.apartment_size)],
                            ['Bedroom', details.bedroom],
                            ['Bathroom', details.bathroom],
                            ['Balcony', details.balcony],
                            ['Kitchen', details.kitchen],
                            ['Living / dining', details.living_dining],
                            ['Parking', details.parking],
                            ['Garage number', details.garage_no],
                            ['Garage size', area(details.garage_size)],
                            ['Direction', details.apartment_direction],
                        ]}
                    />

                    {project.facilities.length > 0 && (
                        <section className="practice-reveal mt-10 md:mt-12">
                            <h2 className="practice-subtitle font-display text-ink">
                                Facilities
                            </h2>
                            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                                {project.facilities.map((facility) => (
                                    <li key={facility} className="flex gap-3">
                                        <Check
                                            className="mt-1 size-4 shrink-0 text-brass"
                                            aria-hidden="true"
                                        />
                                        {facility}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {project.surroundings && (
                        <section className="practice-reveal mt-10 md:mt-12">
                            <h2 className="practice-subtitle font-display text-ink">
                                Surroundings
                            </h2>
                            <p className="mt-5 leading-relaxed whitespace-pre-line text-stone">
                                {project.surroundings}
                            </p>
                        </section>
                    )}
                </div>

                <aside id="enquire" className="scroll-mt-28">
                    <div className="sticky top-28 rounded-md bg-band p-7 ring-1 ring-line">
                        <h2 className="practice-subtitle mb-6 font-display text-ink">
                            Enquire about this project
                        </h2>
                        <InquiryForm compact />
                    </div>
                </aside>
            </div>

            {project.plans.length > 0 && (
                <section className="container-site section-space">
                    <h2 className="practice-subtitle mb-6 font-display text-ink">
                        Floor plans
                    </h2>
                    <FloorPlans plans={project.plans} />
                </section>
            )}

            {project.images.length > 0 && (
                <section className="container-site section-space">
                    <h2 className="practice-subtitle mb-6 font-display text-ink">
                        Gallery
                    </h2>
                    <ImageGallery images={project.images} isPhotos />
                </section>
            )}

            {project.video_url && (
                <section className="container-site section-space">
                    <h2 className="practice-subtitle mb-6 font-display text-ink">
                        Video
                    </h2>
                    <iframe
                        src={project.video_url}
                        title={`${project.title} video`}
                        loading="lazy"
                        allow="encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                        className="aspect-video w-full rounded-md border-0 bg-ink"
                    />
                </section>
            )}

            {project.map_url && (
                <section className="container-site section-space">
                    <h2 className="practice-subtitle mb-6 font-display text-ink">
                        Location
                    </h2>
                    {project.map_embeds ? (
                        <iframe
                            src={project.map_url}
                            title={`Map of ${project.title}`}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            className="aspect-[16/7] min-h-80 w-full rounded-md border-0"
                        />
                    ) : (
                        <SiteButton href={project.map_url} variant="outline">
                            Open in Google Maps
                        </SiteButton>
                    )}
                </section>
            )}
        </article>
    );
}
