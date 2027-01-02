import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vite-plus/test';
import type { FloorPlan } from './floor-plans';
import { FloorPlans } from './floor-plans';

const plan = (values: Partial<FloorPlan>): FloorPlan => ({
    id: 1,
    title: 'Typical floor',
    unit_type: null,
    floor_range: null,
    size: null,
    bedroom: null,
    bathroom: null,
    image: '/plan.webp',
    width: 100,
    height: 50,
    pdf_url: null,
    areas: [],
    ...values,
});

const corners: [number, number][] = [
    [0, 0],
    [0.5, 0],
    [0.5, 0.5],
];

const plans = [
    plan({
        areas: [
            { label: 'Unit A', size: '898 sft', plan_id: 2, points: corners },
            { label: 'Lobby', size: null, plan_id: null, points: corners },
        ],
    }),
    plan({
        id: 2,
        title: 'Type A',
        size: '898 sft',
        pdf_url: '/a.pdf',
        areas: [
            { label: 'Kitchen', size: '7 x 6', plan_id: null, points: corners },
        ],
    }),
];

describe('FloorPlans', () => {
    it('opens an apartment from the full-floor drawing', async () => {
        render(<FloorPlans plans={plans} />);

        const unit = screen.getByRole('button', { name: 'Unit A, 898 sft' });
        await userEvent.click(unit);

        expect(
            screen.getByRole('heading', { name: 'Type A' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Kitchen, 7 x 6' }),
        ).toBeInTheDocument();
    });

    it('needs two taps on a touch screen, so the first can show the size', async () => {
        render(<FloorPlans plans={plans} />);
        const user = userEvent.setup();
        const tap = () =>
            user.pointer({
                keys: '[TouchA]',
                target: screen.getByRole('button', { name: 'Unit A, 898 sft' }),
            });

        await tap();
        expect(
            screen.getByRole('button', { name: 'Unit A, 898 sft' }),
        ).toHaveAttribute('aria-pressed', 'true');
        expect(
            screen.getByRole('heading', { name: 'Typical floor' }),
        ).toBeInTheDocument();

        await tap();
        expect(
            screen.getByRole('heading', { name: 'Type A' }),
        ).toBeInTheDocument();
    });

    it('works from the keyboard', async () => {
        render(<FloorPlans plans={plans} />);
        // The drawing comes before the list, which repeats the same names.
        const [lobby] = screen.getAllByRole('button', { name: 'Lobby' });
        lobby.focus();
        await userEvent.keyboard('{Enter}');

        expect(lobby).toHaveAttribute('aria-pressed', 'true');
    });

    it('switches plans and offers the PDF only where there is one', async () => {
        render(<FloorPlans plans={plans} />);
        expect(screen.queryByRole('link', { name: 'Download PDF' })).toBeNull();

        await userEvent.click(screen.getByRole('button', { name: 'Type A' }));
        expect(
            screen.getByRole('link', { name: 'Download PDF' }),
        ).toHaveAttribute('href', '/a.pdf');
    });

    it('shows a plan without areas as a zoomable image', async () => {
        render(<FloorPlans plans={[plan({})]} />);
        const out = screen.getByRole('button', { name: 'Zoom out' });
        expect(out).toBeDisabled();

        await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
        expect(out).toBeEnabled();
    });
});
