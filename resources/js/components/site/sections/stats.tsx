import { RichHeading } from '@/components/site/rich-heading';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    items: { value: string; label: string }[];
};

export function StatsSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="border-y border-line py-16 md:py-20" data-reveal>
            <div className="container-site grid gap-12 lg:grid-cols-[1fr_2fr] lg:items-center">
                <div>
                    {data.eyebrow && (
                        <p className="mb-4 eyebrow">{data.eyebrow}</p>
                    )}
                    <RichHeading
                        as={headingAs}
                        text={data.heading}
                        className="text-3xl text-ink md:text-4xl"
                    />
                </div>
                <dl className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
                    {data.items.map((item) => (
                        <div
                            key={`${item.value}-${item.label}`}
                            className="border-l border-line pl-5"
                        >
                            <dt className="order-2 mt-2 text-sm text-stone">
                                {item.label}
                            </dt>
                            <dd className="font-display text-5xl text-ink md:text-6xl">
                                {item.value}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}
