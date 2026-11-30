import { Prose } from '@/components/site/prose';
import { RichHeading } from '@/components/site/rich-heading';
import { cn } from '@/lib/utils';
import type { SectionProps } from './types';

type Data = { heading: string | null; body: string; width: 'narrow' | 'wide' };

export function RichTextSection({ data, headingAs }: SectionProps<Data>) {
    return (
        <section className="py-16 md:py-20">
            <div
                className={cn(
                    'container-site',
                    data.width === 'narrow' ? 'max-w-3xl' : 'max-w-5xl',
                )}
            >
                <RichHeading
                    as={headingAs}
                    text={data.heading}
                    className="mb-8 text-4xl text-ink md:text-5xl"
                />
                <Prose html={data.body} />
            </div>
        </section>
    );
}
