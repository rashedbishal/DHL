import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import { SiteBreadcrumbs } from '@/components/site/breadcrumbs';

describe('SiteBreadcrumbs', () => {
    it('renders nothing for a single crumb', () => {
        const { container } = render(
            <SiteBreadcrumbs items={[{ name: 'Home', url: '/' }]} />,
        );

        expect(container).toBeEmptyDOMElement();
    });

    it('links every crumb except the current page', () => {
        render(
            <SiteBreadcrumbs
                items={[
                    { name: 'Home', url: '/' },
                    { name: 'Buy', url: '/buy' },
                    { name: 'Harbour Loft', url: '/properties/harbour-loft' },
                ]}
            />,
        );

        expect(
            screen.getByRole('navigation', { name: 'Breadcrumb' }),
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
            'href',
            '/',
        );
        expect(screen.getByRole('link', { name: 'Buy' })).toHaveAttribute(
            'href',
            '/buy',
        );
        expect(screen.queryByRole('link', { name: 'Harbour Loft' })).toBeNull();
        expect(screen.getByText('Harbour Loft')).toHaveAttribute(
            'aria-current',
            'page',
        );
    });
});
