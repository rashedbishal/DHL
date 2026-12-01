import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import { SectionRenderer } from '@/components/site/sections';
import type { Section } from '@/types';

const richText = (id: number, heading: string): Section => ({
    id,
    type: 'rich_text',
    data: { heading, body: `<p>${heading} body</p>`, width: 'narrow' },
});

describe('SectionRenderer', () => {
    it('renders sections in order and makes the first heading the page h1', () => {
        render(
            <SectionRenderer
                sections={[richText(1, 'About us'), richText(2, 'Our history')]}
                titleRenderedByPage={false}
            />,
        );

        const headings = screen.getAllByRole('heading');

        expect(headings.map((heading) => heading.textContent)).toEqual([
            'About us',
            'Our history',
        ]);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
            'About us',
        );
        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
            'Our history',
        );
    });

    it('uses h2 for every section when the page renders its own title', () => {
        render(
            <SectionRenderer
                sections={[richText(1, 'About us')]}
                titleRenderedByPage={true}
            />,
        );

        expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
            'About us',
        );
    });

    it('skips unknown section types', () => {
        render(
            <SectionRenderer
                sections={[
                    { id: 1, type: 'not_a_section', data: {} },
                    richText(2, 'Terms'),
                ]}
                titleRenderedByPage={false}
            />,
        );

        expect(screen.getAllByRole('heading')).toHaveLength(1);
        expect(screen.getByText('Terms body')).toBeInTheDocument();
    });

    it('renders nothing for statistics or faq sections without items', () => {
        const { container } = render(
            <SectionRenderer
                sections={[
                    {
                        id: 1,
                        type: 'stats',
                        data: { eyebrow: null, heading: 'Figures', items: [] },
                    },
                    {
                        id: 2,
                        type: 'faq',
                        data: { eyebrow: null, heading: 'FAQ', items: [] },
                    },
                ]}
                titleRenderedByPage={false}
            />,
        );

        expect(container).toBeEmptyDOMElement();
    });

    it('renders faq questions with their answers', () => {
        render(
            <SectionRenderer
                sections={[
                    {
                        id: 1,
                        type: 'faq',
                        data: {
                            eyebrow: null,
                            heading: 'Questions',
                            items: [
                                {
                                    id: 7,
                                    question: 'Do you charge fees?',
                                    answer_html: '<p>No.</p>',
                                },
                            ],
                        },
                    },
                ]}
                titleRenderedByPage={true}
            />,
        );

        expect(
            screen.getByRole('heading', {
                level: 3,
                name: 'Do you charge fees?',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('No.')).toBeInTheDocument();
    });
});
