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
import { ConfirmDelete } from '@/components/admin/confirm-delete';

type VisitOptions = {
    onStart?: () => void;
    onFinish?: () => void;
    onSuccess?: () => void;
};

describe('ConfirmDelete', () => {
    let routerDelete: MockInstance<
        (url: string, options: VisitOptions) => void
    >;

    beforeEach(() => {
        routerDelete = vi
            .spyOn(router, 'delete')
            .mockImplementation(() => {}) as unknown as MockInstance<
            (url: string, options: VisitOptions) => void
        >;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('asks for confirmation before deleting', async () => {
        render(
            <ConfirmDelete
                url="/admin/properties/3"
                title="Delete this property?"
            />,
        );

        expect(screen.queryByRole('dialog')).toBeNull();

        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

        expect(
            screen.getByRole('dialog', { name: 'Delete this property?' }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('This action cannot be undone.'),
        ).toBeInTheDocument();
        expect(routerDelete).not.toHaveBeenCalled();
    });

    it('sends nothing when cancelled', async () => {
        render(<ConfirmDelete url="/admin/properties/3" />);

        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(routerDelete).not.toHaveBeenCalled();
    });

    it('sends the delete request and reports success', async () => {
        const onDeleted = vi.fn();
        routerDelete.mockImplementation(
            (_url: string, options: VisitOptions) => {
                options.onStart?.();
                options.onSuccess?.();
                options.onFinish?.();
            },
        );
        render(
            <ConfirmDelete url="/admin/properties/3" onDeleted={onDeleted} />,
        );

        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

        expect(routerDelete).toHaveBeenCalledWith(
            '/admin/properties/3',
            expect.objectContaining({ preserveScroll: true }),
        );
        expect(onDeleted).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('shows that the deletion is in progress', async () => {
        routerDelete.mockImplementation((_url: string, options: VisitOptions) =>
            options.onStart?.(),
        );
        render(<ConfirmDelete url="/admin/properties/3" />);

        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
        await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

        expect(
            screen.getByRole('button', { name: 'Deleting…' }),
        ).toBeDisabled();
    });
});
