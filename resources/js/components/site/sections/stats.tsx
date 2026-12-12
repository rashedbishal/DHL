import { Label } from '@/components/site/practice-ui';
import { RichHeading } from '@/components/site/rich-heading';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    items: { value: string; label: string }[];
    label?: { number: string; text: string };
};

export function StatsSection({ data, headingAs }: SectionProps<Data>) {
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
                {(data.eyebrow || data.heading) && (
                    <div className="practice-reveal mb-12 max-w-3xl">
                        {data.eyebrow && (
                            <p className="mb-4 eyebrow">{data.eyebrow}</p>
                        )}
                        <RichHeading
                            as={headingAs}
                            text={data.heading}
                            className="practice-section-title text-ink"
                        />
                    </div>
                )}
                <dl className="grid grid-cols-2 gap-x-8 gap-y-14 md:grid-cols-4">
                    {data.items.map((item) => (
                        <div
                            key={`${item.value}-${item.label}`}
                            className="practice-reveal border-l border-line pl-6"
                        >
                            <dt className="order-2 mt-4 text-[0.65rem] tracking-[0.1em] text-stone uppercase">
                                {item.label}
                            </dt>
                            <dd className="practice-stat-value font-display text-ink">
                                {/^\d+$/.test(item.value) ? (
                                    <span
                                        className="practice-count"
                                        data-target={item.value}
                                    >
                                        {item.value}
                                    </span>
                                ) : (
                                    item.value
                                )}
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
}
