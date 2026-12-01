import { router } from '@inertiajs/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { MockInstance } from 'vite-plus/test';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { PropertySearch } from '@/components/site/property-search';

const options = {
    types: [{ value: 'villa', label: 'Villa' }],
    locations: [{ value: 'gulshan', label: 'Gulshan' }],
};

describe('PropertySearch', () => {
    let routerGet: MockInstance<typeof router.get>;

    beforeEach(() => {
        routerGet = vi.spyOn(router, 'get').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('searches properties for sale by default', async () => {
        render(<PropertySearch options={options} />);

        expect(screen.getByRole('tab', { name: 'Buy' })).toHaveAttribute(
            'aria-selected',
            'true',
        );

        await userEvent.click(screen.getByRole('button', { name: 'Search' }));

        expect(routerGet).toHaveBeenCalledWith('/buy', {});
    });

    it('switches to rentals and sends only the filled-in filters', async () => {
        render(<PropertySearch options={options} />);

        await userEvent.click(screen.getByRole('tab', { name: 'Rent' }));
        await userEvent.selectOptions(
            screen.getByLabelText('Location'),
            'gulshan',
        );
        await userEvent.type(screen.getByLabelText('Max price'), '2000');
        await userEvent.click(screen.getByRole('button', { name: 'Search' }));

        expect(screen.getByRole('tab', { name: 'Rent' })).toHaveAttribute(
            'aria-selected',
            'true',
        );
        expect(routerGet).toHaveBeenCalledWith('/rent', {
            location: 'gulshan',
            max_price: '2000',
        });
    });

    it('works as a plain form without javascript', () => {
        const { container } = render(<PropertySearch options={options} />);
        const form = container.querySelector('form');

        expect(form).toHaveAttribute('method', 'get');
        expect(form).toHaveAttribute('action', '/buy');
        expect(screen.getByRole('option', { name: 'Villa' })).toHaveValue(
            'villa',
        );
    });
});
