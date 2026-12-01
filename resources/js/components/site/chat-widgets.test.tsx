import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import { ChatWidgets } from '@/components/site/chat-widgets';
import type { SiteData } from '@/types';

function widgets(
    overrides: Partial<SiteData['widgets']> = {},
): SiteData['widgets'] {
    return {
        whatsapp: { url: 'https://wa.me/8801700000000', tooltip: null },
        messenger: { url: 'https://m.me/agency', tooltip: 'Message us' },
        position: 'right',
        animate: false,
        show_mobile: true,
        show_desktop: true,
        ...overrides,
    };
}

describe('ChatWidgets', () => {
    it('renders accessible links that open safely in a new tab', () => {
        render(<ChatWidgets widgets={widgets()} />);

        const whatsapp = screen.getByRole('link', { name: 'Chat on WhatsApp' });
        const messenger = screen.getByRole('link', { name: 'Message us' });

        expect(whatsapp).toHaveAttribute('href', 'https://wa.me/8801700000000');
        expect(messenger).toHaveAttribute('href', 'https://m.me/agency');

        for (const link of [whatsapp, messenger]) {
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        }
    });

    it('only renders the enabled widgets', () => {
        render(<ChatWidgets widgets={widgets({ messenger: null })} />);

        expect(screen.getAllByRole('link')).toHaveLength(1);
    });

    it('renders nothing when no widget is enabled', () => {
        const { container } = render(
            <ChatWidgets
                widgets={widgets({ whatsapp: null, messenger: null })}
            />,
        );

        expect(container).toBeEmptyDOMElement();
    });

    it('renders nothing when hidden on both mobile and desktop', () => {
        const { container } = render(
            <ChatWidgets
                widgets={widgets({ show_mobile: false, show_desktop: false })}
            />,
        );

        expect(container).toBeEmptyDOMElement();
    });
});
