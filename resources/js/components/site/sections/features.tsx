import { CmsIcon } from '@/components/site/icon';
import { Label } from '@/components/site/practice-ui';
import { SectionIntro } from '@/components/site/rich-heading';
import { gridColumns } from '@/lib/grid-columns';
import { cn } from '@/lib/utils';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    items: {
        title: string;
        description: string | null;
        icon?: string | null;
    }[];
    label?: string;
};

export function FeaturesSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    const ItemHeading = headingAs === 'h1' ? 'h2' : 'h3';

    return (
        <section className="section-space">
            <div className="container-site">
                {data.label && (
                    <Label className="mb-8 md:mb-12">{data.label}</Label>
                )}
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    subheading={data.subheading}
                    as={headingAs}
                    className="mb-8 md:mb-12"
                />
                <ul
                    className={cn(
                        'practice-feature-row',
                        gridColumns(data.items.length),
                    )}
                >
                    {data.items.map((item) => (
                        <li key={item.title} className="practice-reveal">
                            <CmsIcon
                                name={item.icon}
                                className="practice-feature-mark"
                            />
                            <span className="inline-flex size-16 items-center justify-center rounded-full border border-ivory/35 text-ivory">
                                <CmsIcon name={item.icon} className="size-7" />
                            </span>
                            <ItemHeading className="mt-10 font-display text-4xl leading-none text-ink md:mt-16">
                                {item.title}
                            </ItemHeading>
                            {item.description && (
                                <p className="mt-4 max-w-sm leading-relaxed text-stone">
                                    {item.description}
                                </p>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
