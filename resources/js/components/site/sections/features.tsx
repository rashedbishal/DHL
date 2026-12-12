import { Label } from '@/components/site/practice-ui';
import { SectionIntro } from '@/components/site/rich-heading';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    items: {
        title: string;
        description: string | null;
        /** Replaces the running number when given. */
        stat?: string | null;
    }[];
    label?: { number: string; text: string };
};

export function FeaturesSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    const level = headingAs === 'h1' ? 'h2' : 'h3';
    const ItemHeading = level;

    return (
        <section className="bg-sand py-20 md:py-28">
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
                    className="mb-14 md:mb-20"
                />
                <ol className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
                    {data.items.map((item, index) => (
                        <li
                            key={item.title}
                            className="practice-reveal border-t border-line pt-6"
                        >
                            <span className="font-display text-lg text-brass italic">
                                {item.stat ||
                                    String(index + 1).padStart(2, '0')}
                            </span>
                            <ItemHeading className="mt-6 font-display text-3xl leading-none tracking-[-0.04em] text-ink">
                                {item.title}
                            </ItemHeading>
                            {item.description && (
                                <p className="mt-3 leading-relaxed text-stone">
                                    {item.description}
                                </p>
                            )}
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
