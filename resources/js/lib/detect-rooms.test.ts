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

    it('splits open floor by its colours and leaves the grass out', () => {
        const [width, height] = [800, 600];
        const data = new Uint8ClampedArray(width * height * 4).fill(255);
        const fill = (
            [x, y, w, h]: number[],
            [r, g, b]: [number, number, number],
        ) => {
            for (let row = y; row < y + h; row++) {
                for (let i = x; i < x + w; i++) {
                    data.set([r, g, b], (row * width + i) * 4);
                }
            }
        };
        fill([50, 50, 700, 500], [40, 40, 40]);
        fill([56, 56, 688, 488], [234, 234, 214]);
        fill([56, 56, 300, 488], [208, 184, 144]);
        fill([56, 450, 688, 94], [88, 128, 64]);
        // A car in the parking bay.
        fill([150, 150, 60, 120], [190, 190, 190]);

        const rooms = detectRooms({ data, width, height });
        const at = (x: number, y: number) =>
            rooms.findIndex((room) => contains(room, [x / width, y / height]));

        expect(rooms).toHaveLength(2);
        expect(at(100, 200)).toBe(at(180, 200));
        expect(at(100, 200)).not.toBe(at(600, 200));
        expect(at(100, 500)).toBe(-1);
    });

    it('continues the line between two floors straight under the cars', () => {
        const [width, height] = [800, 600];
        const data = new Uint8ClampedArray(width * height * 4).fill(255);
        // Two rows of cars, close together, cover most of the left floor.
        const isCar = (x: number, y: number) =>
            x > 110 && x < 346 && y > 210 && y < 530;

        for (let y = 50; y < 550; y++) {
            for (let x = 50; x < 750; x++) {
                const isWall = x < 56 || x >= 744 || y < 56 || y >= 544;
                const shine = 90 + ((x * 7 + y * 13) % 120);
                data.set(
                    isWall
                        ? [40, 40, 40]
                        : isCar(x, y)
                          ? [shine, shine, shine]
                          : x < 350
                            ? [208, 184, 144]
                            : [234, 234, 214],
                    (y * width + x) * 4,
                );
            }
        }

        const rooms = detectRooms({ data, width, height });

        expect(rooms).toHaveLength(2);
        // Two plain rectangles that meet where the floors do.
        rooms.forEach((room) => expect(room).toHaveLength(4));
        const edges = rooms.map((room) => room.map(([x]) => x * width));
        expect(Math.abs(Math.max(...edges[0]) - 350)).toBeLessThan(12);
        expect(Math.abs(Math.min(...edges[1]) - 350)).toBeLessThan(12);
    });

    it('does not take the shine on a car for a floor', () => {
        const [width, height] = [500, 600];
        const data = new Uint8ClampedArray(width * height * 4).fill(255);

        for (let y = 50; y < 550; y++) {
            for (let x = 50; x < 450; x++) {
                const isWall = x < 56 || x >= 444 || y < 56 || y >= 544;
                // Cars fill the bay above the driveway, except on the left.
                const isCar = x > 110 && y < 296;
                const bend = Math.hypot(x - 300, y - 200);
                const isShine = bend > 60 && bend < 84 && x > 300 && y < 200;
                const paint = 90 + ((x * 7 + y * 13) % 120);
                let colour = y < 300 ? [208, 184, 144] : [234, 234, 214];
                if (isCar) colour = [paint, paint, paint];
                if (isShine) colour = [224, 222, 205];
                if (isWall) colour = [40, 40, 40];
                data.set(colour, (y * width + x) * 4);
            }
        }

        expect(detectRooms({ data, width, height })).toHaveLength(2);
    });

    it('does not join two floors by a narrow strip along the edge of the picture', () => {
        const [width, height] = [800, 600];
        const data = new Uint8ClampedArray(width * height * 4).fill(255);

        for (let y = 0; y < 556; y++) {
            for (let x = 50; x < 750; x++) {
                const isStair = x > 340 && x < 460 && y > 8 && y < 306;
                const isWall =
                    x < 56 ||
                    x >= 744 ||
                    y >= 550 ||
                    (isStair && (x < 347 || x > 453 || y < 15 || y > 299));
                let colour = [234, 234, 214];
                if (x > 300 && x < 500 && y > 250) colour = [208, 184, 144];
                if (isStair) colour = [246, 235, 222];
                if (isWall) colour = [40, 40, 40];
                data.set(colour, (y * width + x) * 4);
            }
        }

        const rooms = detectRooms({ data, width, height });
        const at = (x: number, y: number) =>
            rooms.findIndex((room) => contains(room, [x / width, y / height]));

        expect(at(150, 200)).toBeGreaterThanOrEqual(0);
        expect(at(650, 200)).toBeGreaterThanOrEqual(0);
        expect(at(150, 200)).not.toBe(at(650, 200));
    });

    it('does not cut a narrow room in two beside its door', () => {
        const [width, height] = [800, 600];
        const data = new Uint8ClampedArray(width * height * 4).fill(255);
        const fill = ([x, y, w, h]: number[], shade: number) => {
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
        fill([50, 50, 700, 500], 40);
        fill([66, 66, 668, 468], 235);
        // A narrow kitchen in the corner, with its door at the end of the right wall.
        fill([66, 278, 126, 16], 40);
        fill([176, 394, 16, 156], 40);

        const rooms = detectRooms({ data, width, height });
        const at = (x: number, y: number) =>
            rooms.findIndex((room) => contains(room, [x / width, y / height]));

        expect(at(85, 450)).toBeGreaterThanOrEqual(0);
        expect(at(85, 450)).toBe(at(85, 330));
        expect(at(85, 450)).not.toBe(at(500, 300));
    });

    it.each(['a door and a window', 'a sliding door with faint lines'])(
        'separates a bedroom from its veranda by %s',
        (kind) => {
            const [width, height] = [800, 600];
            const data = new Uint8ClampedArray(width * height * 4).fill(255);
            const fill = ([x, y, w, h]: number[], shade: number) => {
                for (let row = y; row < y + h; row++) {
                    for (let i = x; i < x + w; i++) {
                        const p = (row * width + i) * 4;
                        data.fill(shade, p, p + 3);
                    }
                }
            };
            /** A wall: grey with a black outline. */
            const wall = ([x, y, w, h]: number[]) => {
                fill([x, y, w, h], 20);
                fill([x + 3, y + 3, w - 6, h - 6], 185);
            };
            fill([200, 50, 400, 500], 225);
            wall([200, 50, 400, 16]);
            wall([200, 534, 400, 16]);
            wall([200, 50, 16, 500]);
            wall([584, 50, 16, 500]);

            if (kind.startsWith('a door')) {
                // The door, a short piece of wall, the window and the wall again.
                wall([310, 400, 22, 16]);
                fill([332, 400, 200, 16], 255);
                [401, 407, 413].forEach((y) => fill([332, y, 200, 2], 150));
                wall([532, 400, 68, 16]);
            } else {
                wall([430, 400, 170, 16]);
                fill([216, 400, 214, 12], 255);
                fill([216, 402, 214, 2], 140);
                // The second line is missing in places.
                for (let x = 216; x < 430; x += 24) {
                    fill([x, 409, 17, 2], 140);
                }
            }

            const rooms = detectRooms({ data, width, height });
            const at = (x: number, y: number) =>
                rooms.findIndex((room) =>
                    contains(room, [x / width, y / height]),
                );

            expect(at(400, 250)).toBeGreaterThanOrEqual(0);
            expect(at(400, 480)).toBeGreaterThanOrEqual(0);
            expect(at(400, 250)).not.toBe(at(400, 480));
        },
    );

    it('finds the same rooms in a picture that is too large', () => {
        const small = plan(true);
        const [width, height] = [small.width * 4, small.height * 4];
        const data = new Uint8ClampedArray(width * height * 4);

        for (let i = 0; i < width * height; i++) {
            const x = (i % width) >> 2;
            const y = Math.floor(i / width) >> 2;
            const p = (y * small.width + x) * 4;
            for (let k = 0; k < 4; k++) data[i * 4 + k] = small.data[p + k];
        }

        const rooms = detectRooms({ data, width, height });

        expect(rooms).toHaveLength(2);
        expect(contains(rooms[0], [0.3, 0.5])).toBe(true);
        expect(contains(rooms[1], [0.7, 0.5])).toBe(true);
    }, 20_000);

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
