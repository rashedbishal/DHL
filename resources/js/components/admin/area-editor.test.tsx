import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { PlanArea } from '@/components/site/sections/floor-plans';
import { AreaEditor } from './area-editor';

let latest: PlanArea[] = [];
const onDrawing = vi.fn();

function Harness() {
    const [areas, setAreas] = useState<PlanArea[]>([]);
    latest = areas;

    return (
        <AreaEditor
            image="/plan.webp"
            width={200}
            height={100}
            areas={areas}
            onChange={setAreas}
            plans={[{ value: 7, label: 'Type A' }]}
            limits={{ 'plan.area_label': 60, 'plan.size': 60 }}
            errors={{}}
            onDrawing={onDrawing}
        />
    );
}

const point = (clientX: number, clientY: number) => ({
    clientX,
    clientY,
    pointerId: 1,
});

describe('AreaEditor', () => {
    beforeEach(() => {
        latest = [];
        Element.prototype.setPointerCapture = vi.fn();
        vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(
            {
                left: 0,
                top: 0,
                width: 200,
                height: 100,
            } as DOMRect,
        );
    });

    const board = (container: HTMLElement) =>
        container.querySelector('svg[viewBox="0 0 200 100"]')!;

    it('draws a rectangle in any direction, then names and links it', async () => {
        const { container } = render(<Harness />);
        await userEvent.click(
            screen.getByRole('button', { name: 'Draw rectangle' }),
        );
        fireEvent.pointerDown(board(container), point(100, 50));
        fireEvent.pointerMove(board(container), point(20, 10));
        fireEvent.pointerUp(board(container), point(20, 10));

        expect(latest[0].points).toEqual([
            [0.1, 0.1],
            [0.5, 0.1],
            [0.5, 0.5],
            [0.1, 0.5],
        ]);

        await userEvent.type(screen.getByLabelText('Name of area 1'), 'Bed');
        await userEvent.selectOptions(
            screen.getByLabelText('Plan opened by Bed'),
            '7',
        );
        expect(latest[0]).toMatchObject({ label: 'Bed', plan_id: 7 });

        await userEvent.click(
            screen.getByRole('button', { name: 'Remove Bed' }),
        );
        expect(latest).toEqual([]);
    });

    it('ignores a stray click with the rectangle tool', async () => {
        const { container } = render(<Harness />);
        await userEvent.click(
            screen.getByRole('button', { name: 'Draw rectangle' }),
        );
        fireEvent.pointerDown(board(container), point(40, 40));
        fireEvent.pointerUp(board(container), point(40, 40));
        expect(latest).toEqual([]);
    });

    it('draws a shape corner by corner', async () => {
        const { container } = render(<Harness />);
        await userEvent.click(
            screen.getByRole('button', { name: 'Draw shape' }),
        );
        fireEvent.pointerDown(board(container), point(0, 0));
        fireEvent.pointerDown(board(container), point(100, 0));
        expect(
            screen.queryByRole('button', { name: 'Finish shape' }),
        ).toBeNull();
        expect(onDrawing).toHaveBeenLastCalledWith(true);
        fireEvent.pointerDown(board(container), point(100, 100));
        await userEvent.click(
            screen.getByRole('button', { name: 'Finish shape' }),
        );

        expect(latest[0].points).toEqual([
            [0, 0],
            [0.5, 0],
            [0.5, 1],
        ]);
        expect(onDrawing).toHaveBeenLastCalledWith(false);
    });
});
