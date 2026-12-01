import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import { SitePagination } from '@/components/site/pagination';
import type { PaginationLink } from '@/types';

const links: PaginationLink[] = [
    { url: null, label: '&laquo; Previous', active: false },
    { url: '/properties?page=1', label: '1', active: true },
    { url: '/properties?page=2', label: '2', active: false },
    { url: '/properties?page=2', label: 'Next &raquo;', active: false },
];

describe('SitePagination', () => {
    it('renders nothing when there is only one page', () => {
        const { container } = render(
            <SitePagination
                links={links.slice(0, 1).concat(links[1], links[3])}
            />,
        );

        expect(container).toBeEmptyDOMElement();
    });

    it('renders crawlable page links and marks the current page', () => {
        render(<SitePagination links={links} />);

        expect(
            screen.getByRole('navigation', { name: 'Pagination' }),
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '1' })).toHaveAttribute(
            'aria-current',
            'page',
        );
        expect(screen.getByRole('link', { name: '2' })).toHaveAttribute(
            'href',
            '/properties?page=2',
        );
    });

    it('labels the edges as next and previous without html entities', () => {
        render(<SitePagination links={links} />);

        expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute(
            'rel',
            'next',
        );
        // The previous link has no url on page 1, so it is plain text, not a link.
        expect(screen.getByText('Previous').tagName).toBe('SPAN');
        expect(screen.queryByRole('link', { name: 'Previous' })).toBeNull();
    });
});
