import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { PlanArea } from '@/components/site/sections/floor-plans';
import { AreaEditor } from './area-editor';

const findRooms = vi.hoisted(() => vi.fn());
const readRooms = vi.hoisted(() => vi.fn());
vi.mock('@/lib/find-rooms', () => ({ findRooms }));
vi.mock('@/lib/read-rooms', () => ({ readRooms }));

const box = (x: number, y: number, w: number, h: number) => [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
];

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
        readRooms.mockRejectedValue(new Error('no reader'));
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

    const find = () =>
        userEvent.click(screen.getByRole('button', { name: 'Find rooms' }));

    it('adds the rooms it finds, keeps drawn ones, and can be undone', async () => {
        const { container } = render(<Harness />);
        await userEvent.click(
            screen.getByRole('button', { name: 'Draw rectangle' }),
        );
        fireEvent.pointerDown(board(container), point(20, 10));
        fireEvent.pointerUp(board(container), point(20, 10));
        fireEvent.pointerDown(board(container), point(20, 10));
        fireEvent.pointerMove(board(container), point(80, 50));
        fireEvent.pointerUp(board(container), point(80, 50));
        await userEvent.type(screen.getByLabelText('Name of area 1'), 'Bed');

        // The first one is the room already drawn by hand.
        findRooms.mockResolvedValue([
            box(0.11, 0.11, 0.28, 0.38),
            box(0.42, 0.1, 0.3, 0.4),
        ]);
        await find();
        expect(
            await screen.findByText(/^Added 1 area and read 0 names/),
        ).toBeTruthy();
        expect(latest.map((area) => area.label)).toEqual(['Bed', '']);

        await find();
        expect(await screen.findByText(/^No new rooms found/)).toBeTruthy();
        expect(latest).toHaveLength(2);

        await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
        expect(latest.map((area) => area.label)).toEqual(['Bed']);
    });

    it('names a clicked area, joins it to its neighbour and removes the rest', async () => {
        findRooms.mockResolvedValue([
            box(0.1, 0.1, 0.3, 0.4),
            box(0.42, 0.1, 0.3, 0.4),
            box(0.1, 0.8, 0.1, 0.1),
        ]);
        const { container } = render(<Harness />);
        await find();
        await screen.findByText(/^Added 3 areas/);
        const shapes = () => board(container).querySelectorAll('polygon');

        await userEvent.click(shapes()[1]);
        await userEvent.keyboard('Living');
        expect(latest[1].label).toBe('Living');

        await userEvent.click(screen.getByRole('button', { name: 'Join' }));
        await userEvent.click(shapes()[2]);
        expect(screen.getByText(/not next to each other/)).toBeTruthy();
        await userEvent.click(shapes()[0]);
        expect(latest.map((area) => area.label)).toEqual(['Living', '']);

        await userEvent.click(
            screen.getByRole('button', { name: 'Remove 1 without a name' }),
        );
        expect(latest.map((area) => area.label)).toEqual(['Living']);
    });

    it('says so when no room is found or the picture cannot be read', async () => {
        render(<Harness />);
        findRooms.mockResolvedValue([]);
        await find();
        expect(await screen.findByText(/^No rooms found/)).toBeTruthy();

        findRooms.mockRejectedValue(new Error());
        await find();
        expect(await screen.findByText(/could not be read/)).toBeTruthy();
        expect(latest).toEqual([]);
    });

    it('fills in the names it can read, but never changes typed ones', async () => {
        const { container } = render(<Harness />);
        findRooms.mockResolvedValue([
            box(0.1, 0.1, 0.3, 0.4),
            box(0.42, 0.1, 0.3, 0.4),
        ]);
        await find();
        await screen.findByText(/^Added 2 areas/);
        await userEvent.click(board(container).querySelectorAll('polygon')[0]);
        await userEvent.keyboard('My own name');

        readRooms.mockResolvedValue([
            { label: 'Bed 2', size: `12'-0" x 10'-0"` },
        ]);
        await find();
        await screen.findByText(/read 1 name\./);

        expect(readRooms).toHaveBeenLastCalledWith(
            '/plan.webp',
            [latest[1].points],
            expect.any(Function),
        );
        expect(latest).toMatchObject([
            { label: 'My own name', size: null },
            { label: 'Bed 2', size: `12'-0" x 10'-0"` },
        ]);
    });
});
