import { ResponsiveImage } from '@/components/site/responsive-image';
import { SectionIntro } from '@/components/site/rich-heading';
import type { MediaItem } from '@/types';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    items: {
        id: number;
        quote: string;
        author_name: string;
        author_title: string | null;
        photo: MediaItem | null;
    }[];
};

export function TestimonialsSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="overflow-hidden bg-band py-20 text-ivory md:py-28">
            <div className="container-site">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    as={headingAs}
                    tone="light"
                    className="mb-14"
                />
            </div>
            <ul
                className="container-site flex snap-x snap-mandatory [scrollbar-width:thin] gap-6 overflow-x-auto pb-4"
                aria-label="Testimonials"
                tabIndex={0}
            >
                {data.items.map((testimonial) => (
                    <li
                        key={testimonial.id}
                        className="w-[85%] shrink-0 snap-start sm:w-[60%] lg:w-[38%]"
                    >
                        <figure className="flex h-full flex-col border-t border-ivory/20 pt-8">
                            <span
                                aria-hidden="true"
                                className="font-display text-6xl leading-none text-brass"
                            >
                                &ldquo;
                            </span>
                            <blockquote className="mt-2 font-display text-2xl leading-snug text-ivory/95 md:text-[1.7rem]">
                                {testimonial.quote}
                            </blockquote>
                            <figcaption className="mt-auto flex items-center gap-4 pt-10">
                                {testimonial.photo && (
                                    <ResponsiveImage
                                        media={testimonial.photo}
                                        sizes="48px"
                                        className="size-12 shrink-0 rounded-full"
                                    />
                                )}
                                <span>
                                    <span className="block font-medium">
                                        {testimonial.author_name}
                                    </span>
                                    {testimonial.author_title && (
                                        <span className="block text-sm text-ivory/60">
                                            {testimonial.author_title}
                                        </span>
                                    )}
                                </span>
                            </figcaption>
                        </figure>
                    </li>
                ))}
            </ul>
        </section>
    );
}
