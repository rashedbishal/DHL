import { describe, expect, it } from 'vite-plus/test';
import type { Point } from './detect-rooms';
import { contains, detectRooms, isCovered, joinRooms } from './detect-rooms';

const box = (x: number, y: number, w: number, h: number): Point[] => [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
];

/** Two rooms side by side, 600 by 400, with a door gap in the wall between them. */
function plan(doubleWalls: boolean) {
    const [width, height] = [600, 400];
    const data = new Uint8ClampedArray(width * height * 4).fill(255);
    const fill = (
        x: number,
        y: number,
        w: number,
        h: number,
        shade: number,
    ) => {
        for (let row = y; row < y + h; row++) {
            for (let i = x; i < x + w; i++) {
                data.fill(
                    shade,
                    (row * width + i) * 4,
                    (row * width + i) * 4 + 3,
                );
            }
        }
    };
    const walls = [
        [50, 50, 500, 10],
        [50, 340, 500, 10],
        [50, 50, 10, 300],
        [540, 50, 10, 300],
        [295, 50, 10, 200],
        [295, 300, 10, 50],
    ];
    walls.forEach(([x, y, w, h]) => fill(x, y, w, h, 20));

    if (doubleWalls) {
        walls.forEach(([x, y, w, h]) => fill(x + 2, y + 2, w - 4, h - 4, 180));
    }

    return { data, width, height };
}

describe('detectRooms', () => {
    it.each([
        ['outlined walls', true],
        ['solid walls', false],
    ])('finds both rooms in a plan with %s and a door gap', (_, double) => {
        const rooms = detectRooms(plan(double));

        expect(rooms).toHaveLength(2);

        for (const centre of [
            [0.3, 0.5],
            [0.7, 0.5],
        ] as Point[]) {
            expect(rooms.filter((room) => contains(room, centre))).toHaveLength(
                1,
            );
        }

        // Neighbours never overlap.
        expect(isCovered(rooms[0], [rooms[1]])).toBe(false);
    });

    it('finds nothing on an empty page', () => {
        const data = new Uint8ClampedArray(300 * 200 * 4).fill(255);

        expect(detectRooms({ data, width: 300, height: 200 })).toEqual([]);
    });
});

describe('joinRooms', () => {
    it('closes the wall between neighbours', () => {
        const joined = joinRooms(
            box(0.1, 0.1, 0.3, 0.4),
            box(0.42, 0.1, 0.3, 0.4),
            600,
            400,
        )!;

        expect(joined).toHaveLength(4);
        expect(contains(joined, [0.41, 0.3])).toBe(true);
    });

    it('refuses rooms that are far apart', () => {
        expect(
            joinRooms(
                box(0.1, 0.1, 0.1, 0.1),
                box(0.7, 0.7, 0.1, 0.1),
                600,
                400,
            ),
        ).toBeNull();
    });
});
