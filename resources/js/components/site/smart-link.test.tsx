import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import { SmartLink } from '@/components/site/smart-link';

function link(href: string, newTab = false): HTMLElement {
    render(
        <SmartLink href={href} newTab={newTab}>
            Go
        </SmartLink>,
    );

    return screen.getByRole('link', { name: 'Go' });
}

describe('SmartLink', () => {
    it('renders internal paths as same-tab links', () => {
        const element = link('/properties');

        expect(element).toHaveAttribute('href', '/properties');
        expect(element).not.toHaveAttribute('target');
        expect(element).not.toHaveAttribute('rel');
    });

    it('opens external urls in a new tab without leaking the opener', () => {
        const element = link('https://example.com/offers');

        expect(element).toHaveAttribute('href', 'https://example.com/offers');
        expect(element).toHaveAttribute('target', '_blank');
        expect(element).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('treats protocol-relative urls as external, not internal', () => {
        const element = link('//evil.example.com');

        expect(element).toHaveAttribute('href', '//evil.example.com');
        expect(element).not.toHaveAttribute('target');
    });

    it('serves uploaded files as plain links', () => {
        const element = link('/storage/media/brochure.pdf');

        expect(element).toHaveAttribute('href', '/storage/media/brochure.pdf');
        expect(element).not.toHaveAttribute('target');
    });

    it('keeps mail and phone links in the same tab', () => {
        expect(link('mailto:hello@example.com')).not.toHaveAttribute('target');
    });

    it('opens internal links in a new tab when asked to', () => {
        const element = link('/brochure', true);

        expect(element).toHaveAttribute('target', '_blank');
        expect(element).toHaveAttribute('rel', 'noopener noreferrer');
    });
});
