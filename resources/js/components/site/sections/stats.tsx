import { Label } from '@/components/site/practice-ui';
import { RichHeading } from '@/components/site/rich-heading';
import { cn } from '@/lib/utils';
import type { SectionProps } from './types';

type Stat = { value: string; label: string };

type Data = {
    eyebrow: string | null;
    heading: string | null;
    items: Stat[];
    label?: string;
};

/** The figures in one row on one line: two by two on a phone. */
export function StatsGrid({
    items,
    className,
}: {
    items: Stat[];
    className?: string;
}) {
    return (
        <dl
            className={cn(
                'practice-stats grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4',
                className,
            )}
        >
            {items.map((item) => (
                <div
                    key={`${item.value}-${item.label}`}
                    className="practice-reveal flex flex-col-reverse justify-end gap-4 border-l border-line pl-4 md:pl-6"
                >
                    <dt className="text-sm leading-snug text-stone">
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
    );
}

export function StatsSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    return (
        <section className="section-space">
            <div className="container-site">
                {data.label && (
                    <Label className="mb-8 md:mb-12">{data.label}</Label>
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
                <StatsGrid items={data.items} />
            </div>
        </section>
    );
}
