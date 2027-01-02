import type { Point } from './detect-rooms';

/** What a floor plan may call a room, and what the website calls it. */
const NAMES: [string, string][] = [
    ['BED', 'Bed'],
    ['BEDROOM', 'Bed'],
    ['MASTER', 'Master'],
    ['BATH', 'Bath'],
    ['TOILET', 'Toilet'],
    ['KITCHEN', 'Kitchen'],
    ['LIVING', 'Living'],
    ['DINING', 'Dining'],
    ['DRAWING', 'Drawing'],
    ['FAMILY', 'Family'],
    ['VER', 'Veranda'],
    ['VERANDA', 'Veranda'],
    ['VERANDAH', 'Veranda'],
    ['BALCONY', 'Balcony'],
    ['STORE', 'Store'],
    ['STUDY', 'Study'],
    ['PRAYER', 'Prayer room'],
    ['MAID', 'Maid'],
    ['STAIR', 'Stairs'],
    ['STAIRS', 'Stairs'],
    ['LOBBY', 'Lobby'],
    ['LIFT', 'Lift'],
    ['PASSAGE', 'Passage'],
    ['GUARD', 'Guard'],
    ['WAITING', 'Waiting'],
    ['DRIVERS', 'Drivers room'],
    ['GENERATOR', 'Generator'],
    ['STATION', 'Substation'],
    ['SUBSTATION', 'Substation'],
    ['PARKING', 'Parking'],
    ['DRIVE', 'Driveway'],
    ['DRIVEWAY', 'Driveway'],
    ['GARDEN', 'Garden'],
    ['OFFICE', 'Office'],
    ['SHOP', 'Shop'],
];

/** How many letters must change to turn one word into the other. */
function difference(a: string, b: string): number {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);

    for (let i = 1; i <= a.length; i++) {
        const next = [i];

        for (let j = 1; j <= b.length; j++) {
            next[j] = Math.min(
                row[j] + 1,
                next[j - 1] + 1,
                row[j - 1] + +(a[i - 1] !== b[j - 1]),
            );
        }

        row = next;
    }

    return row[b.length];
}

/** The room names in the text read from a room, such as "Living / Dining". Empty when there are none. */
export function roomName(text: string): string {
    const found: string[] = [];

    for (const [, word, number] of text.matchAll(
        /([a-z]{3,})(?:[\s.-]*0?([1-9])(?![\d'’"°]))?/gi,
    )) {
        let best = '';
        let least = Infinity;

        for (const [spelling, name] of NAMES) {
            // Short words must be exact, long ones may have a letter or two read wrongly.
            const allowed =
                spelling.length < 5 ? 0 : spelling.length < 6 ? 1 : 2;
            const upper = word.toUpperCase();
            const off = difference(upper, spelling);
            const isAlike =
                upper.slice(0, 2) === spelling.slice(0, 2) ||
                upper.slice(-2) === spelling.slice(-2);

            if (!isAlike) continue;

            if (off <= allowed && off < least) {
                least = off;
                best = name;
            }
        }

        if (best) {
            const full = number ? `${best} ${number}` : best;
            if (!found.includes(full)) found.push(full);
        }
    }

    return found.slice(0, 3).join(' / ');
}

export type Size = { text: string; across: number; down: number };

/** The size in the text read from a room, in feet. Null when there is none, or more than one. */
export function roomSize(text: string): Size | null {
    const side = String.raw`(\d{1,2})\s?['’°*]?\s?-\s?(\d{1,2})\s?["”'’%]{0,2}`;
    const sizes = [
        ...text.matchAll(
            new RegExp(`(?<!\\d)${side}\\s?[x×]\\s?${side}(?!\\d)`, 'gi'),
        ),
    ];

    if (sizes.length !== 1) {
        return null;
    }

    const [a, b, c, d] = sizes[0].slice(1, 5).map(Number);

    if (b > 11 || d > 11 || a < 2 || c < 2) {
        return null;
    }

    return {
        text: `${a}'-${b}" x ${c}'-${d}"`,
        across: a + b / 12,
        down: c + d / 12,
    };
}

/**
 * Drops sizes that were read wrongly. Every room is drawn to the same scale, so a
 * size that does not fit its room's shape and the other rooms cannot be right.
 */
export function checkSizes(
    rooms: { points: Point[]; size: Size | null }[],
    width: number,
    height: number,
): (string | null)[] {
    const fits = rooms.map(({ points, size }) => {
        if (!size) return [];
        const xs = points.map(([x]) => x * width);
        const ys = points.map(([, y]) => y * height);
        const w = Math.max(...xs) - Math.min(...xs);
        const h = Math.max(...ys) - Math.min(...ys);

        // Some drawings give the height first.
        return [
            [w / size.across, h / size.down],
            [w / size.down, h / size.across],
        ].filter(([a, b]) => Math.max(a, b) / Math.min(a, b) < 1.18);
    });
    const scales = fits
        .flatMap((options) => options.slice(0, 1))
        .map(([a, b]) => Math.sqrt(a * b))
        .sort((a, b) => a - b);

    // One or two sizes cannot confirm each other.
    if (scales.length < 3) {
        return rooms.map(() => null);
    }

    const scale = scales[scales.length >> 1];

    return rooms.map(({ size }, i) =>
        fits[i].some(([a, b]) => Math.abs(Math.sqrt(a * b) / scale - 1) < 0.1)
            ? size!.text
            : null,
    );
}
