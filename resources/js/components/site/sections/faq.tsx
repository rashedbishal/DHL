import { Plus } from 'lucide-react';
import { SectionIntro } from '@/components/site/rich-heading';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    items: { id: number; question: string; answer_html: string }[];
};

export function FaqSection({ data, headingAs }: SectionProps<Data>) {
    if (data.items.length === 0) {
        return null;
    }

    const QuestionTag = headingAs === 'h1' ? 'h2' : 'h3';

    return (
        <section className="py-20 md:py-28">
            <div className="container-site grid gap-12 lg:grid-cols-[1fr_2fr]">
                <SectionIntro
                    eyebrow={data.eyebrow}
                    heading={data.heading}
                    as={headingAs}
                    className="lg:sticky lg:top-32 lg:self-start"
                />
                <div className="border-t border-line">
                    {data.items.map((item) => (
                        <details
                            key={item.id}
                            className="group border-b border-line"
                            data-reveal
                        >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left [&::-webkit-details-marker]:hidden">
                                <QuestionTag className="font-display text-xl text-ink md:text-2xl">
                                    {item.question}
                                </QuestionTag>
                                <Plus
                                    className="size-5 shrink-0 text-brass transition-transform duration-300 group-open:rotate-45"
                                    aria-hidden="true"
                                    strokeWidth={1.4}
                                />
                            </summary>
                            <div
                                className="prose-site pb-7 text-base"
                                dangerouslySetInnerHTML={{
                                    __html: item.answer_html,
                                }}
                            />
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}
