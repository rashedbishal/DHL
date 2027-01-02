import { describe, expect, it } from 'vite-plus/test';
import type { Point } from './detect-rooms';
import { checkSizes, roomName, roomSize } from './room-text';

describe('roomName', () => {
    it.each([
        ['BED -01 | 12\'-6"x 11\'-6"', 'Bed 1'],
        ['SED | BED- 02 | |', 'Bed 2'],
        [
            'LIVING | 11\'-0"x 12\'-9" | TYPE-B | 1395 SFT. | DINING',
            'Living / Dining',
        ],
        ['Toler', 'Toilet'],
        ['VER. | 8\'-3"x 3\'-6"', 'Veranda'],
        ['SUB STATION | GENERATOR', 'Substation / Generator'],
        ['DRIVE WAY | DRIVE WAY', 'Driveway'],
        ['gy =~ | yy | vr', ''],
    ])('reads %s', (text, name) => {
        expect(roomName(text)).toBe(name);
    });
});

describe('roomSize', () => {
    it('reads a size, also with marks misread', () => {
        expect(roomSize('BED | 12\'-6"x 11\'-6"')?.text).toBe(
            '12\'-6" x 11\'-6"',
        );
        expect(roomSize('11-0"x 12\'-9"')?.text).toBe('11\'-0" x 12\'-9"');
    });

    it('refuses impossible or several sizes', () => {
        expect(roomSize('7\'-6"x 3\'-118"')).toBeNull();
        expect(roomSize('4\'-0"x7\'-0" | 9\'-0"x6\'-0"')).toBeNull();
        expect(roomSize('BATH')).toBeNull();
    });
});

describe('checkSizes', () => {
    const room = (w: number, h: number): Point[] => [
        [0, 0],
        [w / 1000, 0],
        [w / 1000, h / 1000],
        [0, h / 1000],
    ];
    const size = (text: string) => roomSize(text);

    it('keeps sizes that fit the scale of the plan and drops the others', () => {
        expect(
            checkSizes(
                [
                    { points: room(120, 100), size: size('12-0 x 10-0') },
                    { points: room(90, 60), size: size('9-0 x 6-0') },
                    { points: room(140, 110), size: size('11-0 x 14-0') },
                    { points: room(120, 100), size: size('2-0 x 10-0') },
                    { points: room(200, 100), size: size('10-0 x 5-0') },
                ],
                1000,
                1000,
            ),
        ).toEqual([
            '12\'-0" x 10\'-0"',
            '9\'-0" x 6\'-0"',
            '11\'-0" x 14\'-0"',
            null,
            null,
        ]);
    });
});
