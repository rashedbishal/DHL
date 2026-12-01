import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import { RichHeading, SectionIntro } from '@/components/site/rich-heading';

describe('RichHeading', () => {
    it('renders words wrapped in asterisks as accent italics', () => {
        render(<RichHeading as="h1" text="Homes built for *generations*" />);

        const heading = screen.getByRole('heading', { level: 1 });

        expect(heading).toHaveTextContent('Homes built for generations');
        expect(heading).not.toHaveTextContent('*');
        expect(heading.querySelector('em')).toHaveTextContent('generations');
    });

    it('defaults to an h2', () => {
        render(<RichHeading text="Plain heading" />);

        expect(
            screen.getByRole('heading', { level: 2, name: 'Plain heading' }),
        ).toBeInTheDocument();
    });

    it('renders nothing without text', () => {
        const { container } = render(<RichHeading text={null} />);

        expect(container).toBeEmptyDOMElement();
    });
});

describe('SectionIntro', () => {
    it('renders nothing when it has no content', () => {
        const { container } = render(<SectionIntro />);

        expect(container).toBeEmptyDOMElement();
    });

    it('renders the eyebrow, heading and subheading', () => {
        render(
            <SectionIntro
                eyebrow="Featured"
                heading="Our *latest* homes"
                subheading="Hand-picked listings."
                as="h3"
            />,
        );

        expect(screen.getByText('Featured')).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { level: 3, name: 'Our latest homes' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Hand-picked listings.')).toBeInTheDocument();
    });
});
