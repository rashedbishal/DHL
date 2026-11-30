import { Link } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { SiteBreadcrumbs } from '@/components/site/breadcrumbs';
import { InquiryForm } from '@/components/site/inquiry-form';
import { PropertyCard } from '@/components/site/property-card';
import { Prose } from '@/components/site/prose';
import { ResponsiveImage } from '@/components/site/responsive-image';
import { RichHeading } from '@/components/site/rich-heading';
import { ImageGallery } from '@/components/site/sections/gallery';
import { VideoPlayer } from '@/components/site/video-player';
import type {
    MediaItem,
    ProjectCard,
    PropertyCard as PropertyCardData,
    SeoData,
} from '@/types';

type Props = {
    project: ProjectCard & {
        description_html: string;
        developer: string | null;
        address: string | null;
        location_url: string | null;
        total_units: number | null;
        images: MediaItem[];
        brochure_url: string | null;
        video: { type: string; url: string } | null;
        latitude: number | null;
        longitude: number | null;
    };
    properties: PropertyCardData[];
    seo: SeoData;
};

export default function ProjectShow({ project, properties, seo }: Props) {
    const facts = [
        ['Status', project.status.label],
        ['Developer', project.developer],
        ['Location', project.location],
        ['Completion', project.completion_date],
        ['Units', project.total_units],
        ['Starting from', project.starting_price_formatted],
    ].filter(
        ([, value]) => value !== null && value !== undefined && value !== '',
    ) as [string, string | number][];

    return (
        <article>
            <header className="relative isolate overflow-hidden bg-ink text-paper">
                <div className="absolute inset-0 -z-10 opacity-60">
                    <ResponsiveImage
                        media={project.cover_image}
                        alt=""
                        priority
                        sizes="100vw"
                        className="h-full w-full"
                    />
                </div>
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 to-black/10" />
                <div className="container-site flex min-h-[62vh] flex-col justify-end pt-16 pb-14">
                    <SiteBreadcrumbs
                        items={seo.breadcrumbs}
                        tone="light"
                        className="mb-8"
                    />
                    <p className="eyebrow text-paper/80">
                        {project.status.label}
                    </p>
                    <RichHeading
                        as="h1"
                        text={project.title}
                        className="mt-4 max-w-4xl text-5xl text-paper md:text-7xl"
                    />
                    {project.tagline && (
                        <p className="mt-5 max-w-2xl text-lg text-paper/80">
                            {project.tagline}
                        </p>
                    )}
                </div>
            </header>

            <div className="container-site grid gap-14 py-16 lg:grid-cols-12">
                <div className="lg:col-span-8">
                    {project.short_description && (
                        <p className="text-2xl leading-relaxed text-ink">
                            {project.short_description}
                        </p>
                    )}
                    <Prose html={project.description_html} className="mt-8" />
                    {project.images.length > 0 && (
                        <div className="mt-14">
                            <h2 className="mb-8 font-display text-3xl text-ink">
                                Gallery
                            </h2>
                            <ImageGallery images={project.images} />
                        </div>
                    )}
                    {project.video && (
                        <div className="mt-14">
                            <h2 className="mb-8 font-display text-3xl text-ink">
                                Video
                            </h2>
                            <VideoPlayer
                                title={project.title}
                                source={project.video.type}
                                url={project.video.url}
                                poster={project.cover_image}
                            />
                        </div>
                    )}
                </div>
                <aside className="flex flex-col gap-8 lg:col-span-4">
                    {facts.length > 0 && (
                        <dl className="rounded-md bg-paper p-8 ring-1 ring-line">
                            {facts.map(([label, value]) => (
                                <div
                                    key={label}
                                    className="flex justify-between gap-6 border-b border-line py-3 last:border-0"
                                >
                                    <dt className="text-stone">{label}</dt>
                                    <dd className="text-right font-medium text-ink">
                                        {label === 'Location' &&
                                        project.location_url ? (
                                            <Link
                                                href={project.location_url}
                                                className="underline underline-offset-4"
                                            >
                                                {value}
                                            </Link>
                                        ) : (
                                            value
                                        )}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {project.brochure_url && (
                        <a
                            href={project.brochure_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink text-xs font-semibold tracking-[0.14em] text-ink uppercase hover:bg-ink hover:text-paper"
                        >
                            <Download className="size-4" aria-hidden="true" />
                            Download brochure
                        </a>
                    )}
                    <div className="rounded-md bg-ink p-8 text-paper">
                        <p className="font-display text-3xl">
                            Register your interest
                        </p>
                        <InquiryForm
                            type="general"
                            projectId={project.id}
                            tone="dark"
                            compact
                            submitLabel="Register interest"
                            className="mt-6"
                        />
                    </div>
                </aside>
            </div>

            {properties.length > 0 && (
                <section className="border-t border-line bg-paper py-20">
                    <div className="container-site">
                        <h2 className="mb-12 font-display text-4xl text-ink">
                            Available in this project
                        </h2>
                        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                            {properties.map((property) => (
                                <PropertyCard
                                    key={property.id}
                                    property={property}
                                />
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </article>
    );
}
