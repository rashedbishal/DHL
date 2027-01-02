/**
 * Finds the rooms in a floor plan drawing. It runs in the admin's browser, so the
 * server does no work.
 *
 * How it works: find the walls, close the doors and windows in them, and every
 * space that is still enclosed is a room.
 */
/** Large enough to see the walls, small enough to finish in a few seconds. */
const MAX_SIDE = 1600;

export type Point = [number, number];
export type Pixels = {
    data: Uint8ClampedArray | Uint8Array;
    width: number;
    height: number;
};

type Mask = Uint8Array;
type Grid = { w: number; h: number };
/** A closed doorway. It is doubtful when something is drawn across it. */
type Strip = {
    left: number;
    right: number;
    top: number;
    bottom: number;
    isDoubtful: boolean;
};
type Segment = { from: number; to: number; low: number; high: number };

/** The same grid seen with rows and columns swapped, so one routine serves both directions. */
const transpose = (mask: Mask, { w, h }: Grid): Mask => {
    const out = new Uint8Array(mask.length);

    // In small blocks, which is several times faster on a large picture.
    for (let top = 0; top < h; top += 32) {
        for (let left = 0; left < w; left += 32) {
            const bottom = Math.min(h, top + 32);
            const right = Math.min(w, left + 32);

            for (let y = top; y < bottom; y++) {
                for (let x = left; x < right; x++) {
                    out[x * h + y] = mask[y * w + x];
                }
            }
        }
    }

    return out;
};

/** Keeps runs of at least `min` pixels along each row. */
function rowRuns(mask: Mask, { w, h }: Grid, min: number): Mask {
    const out = new Uint8Array(mask.length);

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w;) {
            if (!mask[y * w + x]) {
                x++;
                continue;
            }

            const start = x;

            while (x < w && mask[y * w + x]) {
                x++;
            }

            if (x - start >= min) {
                out.fill(1, y * w + start, y * w + x);
            }
        }
    }

    return out;
}

/** The most common length of the runs along each row, up to `max`. */
function thickness(mask: Mask, { w, h }: Grid, max: number): number {
    const counts = new Uint32Array(max + 1);

    for (let y = 0; y < h; y++) {
        let run = 0;

        for (let x = 0; x <= w; x++) {
            if (x < w && mask[y * w + x]) {
                run++;
            } else {
                if (run > 0 && run <= max) {
                    counts[run]++;
                }

                run = 0;
            }
        }
    }

    return counts.indexOf(Math.max(...counts));
}

/** Grows (1) or shrinks (0) a mask by `r` pixels in every direction. */
function spread(mask: Mask, grid: Grid, r: number, value: 0 | 1): Mask {
    const pass = (source: Mask, { w, h }: Grid) => {
        const out = new Uint8Array(source.length);

        for (let y = 0; y < h; y++) {
            let last = -1e6;
            const row = y * w;

            for (let x = 0; x < w; x++) {
                if (source[row + x] === value) {
                    last = x;
                }

                out[row + x] = x - last <= r ? value : 1 - value;
            }

            last = 1e6;

            for (let x = w - 1; x >= 0; x--) {
                if (source[row + x] === value) {
                    last = x;
                }

                if (last - x <= r) {
                    out[row + x] = value;
                }
            }
        }

        return out;
    };
    const turned = { w: grid.h, h: grid.w };

    return transpose(pass(transpose(pass(mask, grid), grid), turned), turned);
}

const open = (mask: Mask, grid: Grid, r: number) =>
    spread(spread(mask, grid, r, 0), grid, r, 1);

/** Connected areas of a mask, as lists of pixel positions. */
function components(mask: Mask, { w, h }: Grid): Int32Array[] {
    const seen = new Uint8Array(mask.length);
    const queue = new Int32Array(mask.length);
    const found: Int32Array[] = [];

    for (let start = 0; start < mask.length; start++) {
        if (!mask[start] || seen[start]) {
            continue;
        }

        let size = 0;
        const visit = (position: number) => {
            if (mask[position] && !seen[position]) {
                seen[position] = 1;
                queue[size++] = position;
            }
        };
        visit(start);

        for (let i = 0; i < size; i++) {
            const position = queue[i];
            const x = position % w;

            if (x > 0) visit(position - 1);
            if (x < w - 1) visit(position + 1);
            if (position >= w) visit(position - w);
            if (position < w * (h - 1)) visit(position + w);
        }

        found.push(queue.slice(0, size));
    }

    return found;
}

/**
 * Walls drawn as two dark lines with an even fill between them. Returns the
 * stretches across each column where that pattern occurs.
 */
function sandwiches(
    dark: Mask,
    fill: Mask,
    { w, h }: Grid,
    maxWall: number,
    each: (x: number, top: number, bottom: number) => void,
) {
    for (let x = 0; x < w; x++) {
        for (let y = 0; y < h;) {
            if (!dark[y * w + x]) {
                y++;
                continue;
            }

            const top = y;

            while (y < h && dark[y * w + x]) y++;
            const inside = y;
            let filled = 0;

            while (y < h && !dark[y * w + x] && y - top <= maxWall) {
                filled += fill[y * w + x];
                y++;
            }

            const gap = y - inside;

            if (y < h && dark[y * w + x] && gap >= 2 && filled >= gap * 0.7) {
                let bottom = y;

                while (
                    bottom < h &&
                    dark[bottom * w + x] &&
                    bottom - y < maxWall / 3
                ) {
                    bottom++;
                }

                each(x, top, bottom);
            }
        }
    }
}

/** The smallest box around an area. */
function box(pixels: Int32Array, w: number): Segment {
    let from = Infinity,
        to = 0,
        low = Infinity,
        high = 0;

    for (const p of pixels) {
        const x = p % w;
        const y = (p - x) / w;
        from = Math.min(from, x);
        to = Math.max(to, x);
        low = Math.min(low, y);
        high = Math.max(high, y);
    }

    return { from, to, low, high };
}

/** The straight pieces of a mask of horizontal walls. */
function segments(mask: Mask, grid: Grid, wall: number): Segment[] {
    return components(mask, grid)
        .map((pixels) => box(pixels, grid.w))
        .filter(
            (s) => s.to - s.from >= wall * 0.8 && s.high - s.low < wall * 2.2,
        );
}

/**
 * Closes doors: looks along the row from the end of each wall to the next wall.
 * `along` are the walls that run this way, `across` the ones that run the other way.
 */
function closeDoors(
    shade: Uint8Array,
    along: Segment[],
    across: Segment[],
    columns: Segment[],
    walls: Mask,
    { w, h }: Grid,
    wall: number,
    out: Mask,
): Strip[] {
    const doorways: Strip[] = [];
    /** Nothing is drawn across a real doorway. Letters or furniture mean open floor. */
    const isDrawnOn = (
        low: number,
        high: number,
        start: number,
        end: number,
        step: number,
    ) => {
        const edge = Math.round((high - low) * 0.25);
        let lightest = 0;
        let strokes = 0;
        let before = false;

        for (let i = start; i !== end; i += step) {
            for (let y = low + edge; y <= high - edge; y++) {
                lightest = Math.max(lightest, shade[y * w + i]);
            }
        }

        for (let i = start; i !== end; i += step) {
            let drawn = false;

            for (let y = low + edge; y <= high - edge; y++) {
                drawn ||= shade[y * w + i] < lightest - 90;
            }

            strokes += +(drawn && !before);
            before = drawn;
        }

        return strokes >= 3;
    };
    const look = (
        low: number,
        high: number,
        start: number,
        step: number,
        widest: number,
    ) => {
        for (
            let x = start;
            x >= 0 && x < w && Math.abs(x - start) <= widest;
            x += step
        ) {
            let solid = 0;

            for (let y = low; y <= high; y++) {
                solid += walls[y * w + x];
            }

            if (solid > (high - low) * 0.3) {
                doorways.push({
                    left: Math.min(start, x),
                    right: Math.max(start, x),
                    top: low,
                    bottom: high,
                    isDoubtful: isDrawnOn(low, high, start, x, step),
                });

                for (let y = low; y <= high; y++) {
                    for (let i = start; i !== x; i += step) {
                        out[y * w + i] = 1;
                    }
                }

                return;
            }
        }
    };

    // Where a column interrupts a wall, the wall has not ended.
    const goesOn = (x: number, y: number) =>
        x >= 0 && x < w && y >= 0 && y < h && walls[y * w + x] === 1;
    const past = Math.round(wall * 0.9);

    for (const { from, to, low, high } of along) {
        for (const step of [-1, 1]) {
            const end = step > 0 ? to : from;

            if (goesOn(end + step * past, (low + high) >> 1)) {
                continue;
            }

            const inner = Math.round(end - step * wall * 0.5);
            const above = low - Math.round(wall * 1.3);
            const below = high + Math.round(wall * 1.3);
            const corner =
                (above >= 0 && walls[above * w + inner]) ||
                (below < h && walls[below * w + inner]);

            look(low, high, end + step, step, wall * (corner ? 8 : 13));
        }
    }

    // A door beside the end of a wall that runs the other way.
    for (const { from, to, low, high } of across) {
        for (const top of [from, to - wall + 1]) {
            const beyond = top === from ? from - past : to + past;

            if (goesOn((low + high) >> 1, beyond)) {
                continue;
            }

            const bottom = Math.min(h - 1, top + wall - 1);
            look(Math.max(0, top), bottom, low - 1, -1, wall * 8);
            look(Math.max(0, top), bottom, high + 1, 1, wall * 8);
        }
    }

    // A door that hangs on a column, in line with the wall on its other side.
    for (const { from, to, low, high } of columns) {
        for (const top of [low, high - wall + 1]) {
            for (const [end, step] of [
                [from - 1, -1],
                [to + 1, 1],
            ]) {
                const bottom = top + wall - 1;
                let x = end;
                const solid = (at: number) => {
                    let n = 0;
                    for (let y = top; y <= bottom; y++) n += walls[y * w + at];

                    return at >= 0 && at < w && n > wall * 0.6;
                };
                while (!solid(x) && Math.abs(x - end) <= wall * 12) x += step;
                let length = 0;
                while (solid(x + length * step)) length++;

                if (
                    Math.abs(x - end) > wall * 3 &&
                    Math.abs(x - end) <= wall * 12 &&
                    length > wall * 2
                ) {
                    look(top, bottom, end, step, wall * 12);
                }
            }
        }
    }

    return doorways;
}

/** How many thin level lines pass close to each pixel: one, or two and more. */
function thinLines(shade: Uint8Array, { w, h }: Grid, wall: number): Mask {
    const thin = new Uint8Array(w * h);

    for (let y = 3; y < h - 3; y++) {
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            thin[i] = +(
                shade[i] + 18 < shade[i - 3 * w] &&
                shade[i] + 18 < shade[i + 3 * w]
            );
        }
    }

    // Two lines or more, closer together than a wall is thick.
    const reach = Math.ceil(wall / 2);
    const near = new Uint8Array(w * h);

    for (let x = 0; x < w; x++) {
        for (let y = reach; y < h - reach; y++) {
            let lines = 0;

            for (let i = y - reach; i <= y + reach; i++) {
                lines += +(thin[i * w + x] && !thin[(i - 1) * w + x]);
            }

            near[y * w + x] = Math.min(lines, 2);
        }
    }

    return near;
}

/**
 * Short pieces of wall between a window and a door: a small outlined box, as
 * thick as a wall, with the lines of a window at one of its ends.
 */
function findPiers(
    shade: Uint8Array,
    lines: Mask,
    grid: Grid,
    wall: number,
): Segment[] {
    const { w } = grid;
    const black = shade.map((v) => +(v < 100));

    return components(black, grid)
        .map((pixels) => ({ ...box(pixels, w), pixels }))
        .filter(({ from, to, low, high, pixels }) => {
            const [across, deep] = [to - from + 1, high - low + 1];

            if (
                across < wall * 0.8 ||
                across > wall * 4 ||
                deep < wall * 0.6 ||
                deep > wall * 1.5
            ) {
                return false;
            }

            // Its outline is closed on all four sides.
            const sides = [new Set(), new Set(), new Set(), new Set()];
            for (const p of pixels) {
                const [x, y] = [p % w, Math.floor(p / w)];
                if (y - low < 3) sides[0].add(x);
                if (high - y < 3) sides[1].add(x);
                if (x - from < 3) sides[2].add(y);
                if (to - x < 3) sides[3].add(y);
            }
            if (
                sides.some(
                    (side, k) => side.size < (k < 2 ? across : deep) * 0.9,
                )
            ) {
                return false;
            }

            // A window starts at one of its ends.
            const middle = (low + high) >> 1;
            return [
                [from - 3, -1],
                [to + 3, 1],
            ].some(([start, step]) => {
                const length = Math.round(wall * 2.5);
                let seen = 0;
                for (let i = 0; i < length; i++) {
                    seen += +(lines[middle * w + start + i * step] === 2);
                }
                return seen > length * 0.85;
            });
        })
        .map(({ from, to, low, high }) => ({ from, to, low, high }));
}

/** Closes windows and sliding doors: thin parallel lines that run from wall to wall. */
function closeWindows(
    shade: Uint8Array,
    lines: Mask,
    walls: Mask,
    { w, h }: Grid,
    wall: number,
    out: Mask,
) {
    const near = Math.round(wall * 0.8);
    /** The white panel of a sliding door, on either side of its line. */
    const isPanel = (x: number, y: number) => {
        let white = 0;

        for (let row = Math.max(0, y - 3); row <= Math.min(h - 1, y + 3); row++)
            white += +(shade[row * w + x] >= 250);

        return white >= 2;
    };

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w;) {
            if (lines[y * w + x] < 2) {
                x++;
                continue;
            }

            const start = x;
            let last = x;
            let paired = 0;
            let isOneLine = true;

            // Small breaks are allowed where the lines are faint, and longer ones
            // where one of the lines goes on.
            while (x < w && x - last <= (isOneLine ? wall : 3)) {
                const here = lines[y * w + x];

                if (here === 2) {
                    last = x;
                    paired++;
                }

                isOneLine =
                    here === 2 || (isOneLine && here === 1 && isPanel(x, y));
                x++;
            }

            const wallAt = (from: number, step: number) => {
                for (let i = 0; i <= near; i++) {
                    if (walls[y * w + from + i * step]) return from + i * step;
                }

                return -1;
            };
            const left = wallAt(start, -1);
            const right = wallAt(last, 1);

            if (
                last - start >= wall * 2.5 &&
                last - start <= wall * 24 &&
                paired > (last - start) * 0.6 &&
                left >= 0 &&
                right >= 0
            ) {
                // Fill as deep as the wall beside the window, so the room's edge stays straight.
                let [low, high] = [y, y];

                for (const x of [left - 2, right + 2]) {
                    let a = y;
                    let b = y;
                    while (a > 0 && walls[(a - 1) * w + x]) a--;
                    while (b < h - 1 && walls[(b + 1) * w + x]) b++;

                    if (b - a > high - low && b - a < wall * 1.6) {
                        [low, high] = [a, b];
                    }
                }

                for (let row = low; row <= high; row++) {
                    out.fill(1, row * w + left, row * w + right + 1);
                }
            }
        }
    }
}

/** The corners of an area's outline. */
function outline(pixels: Int32Array, { w, h }: Grid): Point[] {
    const inside = new Uint8Array((w + 2) * (h + 2));
    const W = w + 2;

    for (const p of pixels) {
        inside[(Math.floor(p / w) + 1) * W + (p % w) + 1] = 1;
    }

    // Walk along the pixel edges, keeping the area on the right-hand side.
    const first = pixels.reduce((a, b) => Math.min(a, b));
    const sx = (first % w) + 1;
    const sy = Math.floor(first / w) + 1;
    let x = sx,
        y = sy,
        d = 0;
    const DX = [1, 0, -1, 0];
    const DY = [0, 1, 0, -1];
    const at = (px: number, py: number) => inside[py * W + px];
    const points: Point[] = [];

    do {
        const ahead = [
            [at(x, y - 1), at(x, y)],
            [at(x, y), at(x - 1, y)],
            [at(x - 1, y), at(x - 1, y - 1)],
            [at(x - 1, y - 1), at(x, y - 1)],
        ][d];
        const turn = ahead[0] ? 3 : ahead[1] ? 0 : 1;

        if (turn) {
            points.push([x - 1, y - 1]);
            d = (d + turn) % 4;

            if (turn === 3) {
                x += DX[d];
                y += DY[d];
            }
        } else {
            x += DX[d];
            y += DY[d];
        }
    } while (!(x === sx && y === sy && d === 0) && points.length < 20000);

    return points;
}

/** Douglas-Peucker: drops corners that stray less than `tolerance` from a straight line. */
function simplify(points: Point[], tolerance: number): Point[] {
    const far = (from: number, to: number) => {
        const [ax, ay] = points[from];
        const [bx, by] = points[to % points.length];
        const length = Math.hypot(bx - ax, by - ay) || 1;
        let best = 0,
            index = -1;

        for (let i = from + 1; i < to; i++) {
            const [px, py] = points[i];
            const off =
                from === 0 && to === points.length
                    ? Math.hypot(px - ax, py - ay)
                    : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) /
                      length;

            if (off > best) {
                best = off;
                index = i;
            }
        }

        return { best, index };
    };
    const keep = (from: number, to: number): number[] => {
        const { best, index } = far(from, to);

        return index > 0 && best > tolerance
            ? [...keep(from, index), ...keep(index, to)]
            : [from];
    };

    return keep(0, points.length).map((i) => points[i]);
}

/** Makes nearly upright and nearly level edges exactly so. */
function straighten(points: Point[], tolerance: number): Point[] {
    const out = points.map((p): Point => [...p]);

    for (const axis of [0, 1] as const) {
        for (let i = 0; i < out.length; i++) {
            const a = out[i];
            const b = out[(i + 1) % out.length];
            const along = Math.abs(a[1 - axis] - b[1 - axis]);

            if (
                Math.abs(a[axis] - b[axis]) <= tolerance &&
                along > Math.abs(a[axis] - b[axis]) * 3
            ) {
                const middle = (a[axis] + b[axis]) / 2;
                a[axis] = middle;
                b[axis] = middle;
            }
        }
    }

    return out.filter((p, i) => {
        const a = out[(i + out.length - 1) % out.length];
        const b = out[(i + 1) % out.length];

        // Corners in the middle of a straight edge are not needed.
        return (
            Math.abs(
                (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]),
            ) > 1
        );
    });
}

/** An area's corners as fractions of the image. At most 40 can be stored. */
function corners(area: Int32Array, grid: Grid, unit: number): Point[] {
    const edge = outline(area, grid);
    let points: Point[] = [];

    for (
        let t = 0.7;
        t < 4 && (!points.length || points.length > 40);
        t += 0.4
    ) {
        points = straighten(simplify(edge, unit * t), unit * 1.5);
    }

    return points.map(([x, y]): Point => [x / grid.w, y / grid.h]);
}

/** The walls, and the walls with their doors and windows closed. */
export function analyse({ data, width: w, height: h }: Pixels) {
    const grid = { w, h };
    const turned = { w: h, h: w };
    const size = Math.max(w, h);
    const dark = new Uint8Array(w * h);
    const grey = new Uint8Array(w * h);
    const shade = new Uint8Array(w * h);
    // The same without red: entrance arrows and door leaves do belong in a doorway.
    const ink = new Uint8Array(w * h);
    const white = new Uint8Array(w * h);

    for (let i = 0, p = 0; i < w * h; i++, p += 4) {
        const r = data[p],
            g = data[p + 1],
            b = data[p + 2];
        const high = Math.max(r, g, b);
        const low = Math.min(r, g, b);
        dark[i] = +(high < 125 && high - low < 45);
        grey[i] = +(high - low < 22 && low > 110);
        shade[i] = (r + g + b) / 3;
        ink[i] = r > g + 50 ? 255 : shade[i];
        white[i] = +(low > 250);
    }

    // How thick are the walls? The most common distance between two dark lines.
    const maxWall = Math.round(size / 45);
    const counts = new Float64Array(maxWall * 2 + 4);
    const darkT = transpose(dark, grid);
    const greyT = transpose(grey, grid);
    // Only stretches that stay the same for a while: letters and textures do not.
    const count = (length: number) => {
        let column = -1;
        let before = new Int32Array(length + 2);
        let now = new Int32Array(length + 2);

        return (x: number, top: number, bottom: number) => {
            if (x !== column) {
                before = x === column + 1 ? now : new Int32Array(length + 2);
                now = new Int32Array(length + 2);
                column = x;
            }

            const run =
                1 + Math.max(before[top], before[top + 1], before[top + 2]);
            now[top + 1] = run;

            if (run > size / 60) {
                counts[bottom - top]++;
            }
        };
    };
    sandwiches(dark, grey, grid, maxWall, count(h));
    sandwiches(darkT, greyT, turned, maxWall, count(w));
    let wall = 0;
    let best = 0;

    for (
        let t = Math.max(4, Math.round(size / 300));
        t < counts.length - 1;
        t++
    ) {
        const near = counts[t - 1] + counts[t] + counts[t + 1];

        if (near > best) {
            best = near;
            wall = t;
        }
    }

    // A small building has little wall. Plans with single lines have next to none of these.
    const doubleLines = best > size * 0.6;

    if (doubleLines) {
        // Walls share one shade of fill. Letters and furniture have another, so only that shade counts.
        const shades = new Float64Array(256);
        const collect =
            (shadeOf: Uint8Array, g: Grid) =>
            (x: number, top: number, bottom: number) => {
                if (Math.abs(bottom - top - wall) <= 1) {
                    shades[shadeOf[((top + bottom) >> 1) * g.w + x]]++;
                }
            };
        sandwiches(dark, grey, grid, maxWall, collect(shade, grid));
        sandwiches(
            darkT,
            greyT,
            turned,
            maxWall,
            collect(transpose(shade, grid), turned),
        );
        let common = 0;
        let most = 0;

        for (let v = 4; v < 252; v++) {
            let near = 0;
            for (let i = v - 4; i <= v + 4; i++) near += shades[i];

            if (near > most) {
                most = near;
                common = v;
            }
        }

        for (let i = 0; i < grey.length; i++) {
            grey[i] &= +(Math.abs(shade[i] - common) <= 12);
        }
        greyT.set(transpose(grey, grid));
    }

    const extra = new Uint8Array(w * h);
    let level: Mask;
    let upright: Mask;

    if (doubleLines) {
        const mark = (d: Mask, f: Mask, g: Grid) => {
            const out = new Uint8Array(w * h);
            sandwiches(d, f, g, maxWall, (x, top, bottom) => {
                if (bottom - top >= wall * 0.6 && bottom - top <= wall * 1.5) {
                    for (let y = top; y < bottom; y++) out[y * g.w + x] = 1;
                }
            });

            return rowRuns(out, g, Math.round(wall * 0.8));
        };
        level = mark(dark, grey, grid);
        upright = mark(darkT, greyT, turned);

        // Add the rest of each wall: strips of the same shade that touch what was found.
        const strips = open(grey, grid, Math.max(1, Math.round(wall * 0.18)));
        const thick = open(grey, grid, Math.round(wall * 0.85));

        // A small block is a piece of wall too. A large one is a floor of the same shade.
        for (const pixels of components(thick, grid)) {
            if (pixels.length < wall * wall * 12) {
                for (const p of pixels) thick[p] = 0;
            }
        }

        const floors = spread(thick, grid, 2, 1);

        for (let i = 0; i < strips.length; i++) {
            strips[i] &= 1 - floors[i];
        }

        const found = transpose(upright, turned);

        for (const pixels of components(strips, grid)) {
            let known = 0;

            for (const p of pixels) known += level[p] | found[p];

            if (known > pixels.length * 0.25) {
                for (const p of pixels) extra[p] = 1;
            }
        }

        // With their outlines.
        const edge = spread(extra, grid, 2, 1);

        for (let i = 0; i < edge.length; i++) {
            extra[i] |= edge[i] & dark[i];
        }
    } else {
        // Walls drawn as single thick or thin lines: any long straight line.
        level = rowRuns(dark, grid, Math.round(size / 14));
        upright = rowRuns(darkT, turned, Math.round(size / 14));
        wall = Math.max(
            4,
            Math.round(size / 150),
            thickness(transpose(level, grid), turned, maxWall),
            thickness(transpose(upright, turned), grid, maxWall),
        );
    }

    const uprightBack = transpose(upright, turned);
    const columns = doubleLines
        ? open(dark, grid, Math.max(2, Math.round(wall * 0.4)))
        : new Uint8Array(w * h);
    const walls = new Uint8Array(w * h);

    for (let i = 0; i < walls.length; i++) {
        walls[i] = level[i] | uprightBack[i] | columns[i] | extra[i];
    }

    // Specks in textures and letters are not walls.
    for (const pixels of components(walls, grid)) {
        if (pixels.length < wall * wall * 1.1) {
            for (const p of pixels) {
                walls[p] = level[p] = uprightBack[p] = 0;
            }
        }
    }

    const wallsT = transpose(walls, grid);
    const closed = walls.slice();
    // Straight pieces of wall, for finding their ends.
    const long = Math.round(wall * 1.6);
    const straight = (mask: Mask, across: Mask, g: Grid, back: Grid) => {
        // Without the columns and crossing walls, or a short stub beside one is overlooked.
        const thick = transpose(rowRuns(across, back, wall * 2), back);

        return segments(
            rowRuns(mask, g, long).map((on, i) => on & (1 - thick[i])),
            g,
            wall,
        );
    };
    const levels = straight(walls, wallsT, grid, turned);
    const uprights = straight(wallsT, walls, turned, grid);
    // Columns that stand in or against a wall.
    const posts = components(open(walls, grid, Math.round(wall * 0.7)), grid)
        .map((pixels) => box(pixels, w))
        .filter(
            ({ from, to, low, high }) =>
                Math.max(to - from, high - low) < wall * 5,
        );
    const lines = thinLines(shade, grid, wall);
    const shadeT = transpose(shade, grid);
    const linesT = thinLines(shadeT, turned, wall);
    const piers = findPiers(shade, lines, grid, wall);
    const piersT = findPiers(shadeT, linesT, turned, wall);
    levels.push(...piers);
    uprights.push(...piersT);

    const mark = ({ from, to, low, high }: Segment, mask: Mask, g: Grid) => {
        for (let y = low; y <= high; y++) {
            mask.fill(1, y * g.w + from, y * g.w + to + 1);
        }
    };
    const turn = ({ from, to, low, high }: Segment): Segment => ({
        from: low,
        to: high,
        low: from,
        high: to,
    });

    for (const pier of [...piers, ...piersT.map(turn)]) {
        mark(pier, walls, grid);
        mark(pier, closed, grid);
        mark(turn(pier), wallsT, turned);
    }

    const doorways = closeDoors(
        ink,
        levels,
        uprights,
        posts,
        walls,
        grid,
        wall,
        closed,
    );
    closeWindows(shade, lines, walls, grid, wall, closed);
    const closedT = transpose(closed, grid);
    const turnedDoorways = closeDoors(
        transpose(ink, grid),
        uprights,
        levels,
        posts.map(turn),
        wallsT,
        turned,
        wall,
        closedT,
    );
    closeWindows(shadeT, linesT, wallsT, turned, wall, closedT);

    return {
        grid,
        wall,
        doubleLines,
        walls,
        closed: transpose(closedT, turned),
        white,
        doorways: [
            ...doorways,
            ...turnedDoorways.map(
                ({ left, right, top, bottom, isDoubtful }) => ({
                    isDoubtful,
                    left: top,
                    right: bottom,
                    top: left,
                    bottom: right,
                }),
            ),
        ],
    };
}

const isGrass = ([r, g, b]: number[]) => g > r + 20 && g > b + 30;
const isRoad = ([r, g, b]: number[]) =>
    Math.max(r, g, b) - Math.min(r, g, b) < 8 && r < 225;

/** Colours that cover a good part of an area: its floors. */
function floorColours(data: Pixels['data'], area: Mask): number[][] {
    const SIDE = 64;
    const counts = new Float64Array(SIDE ** 3);
    let total = 0;

    for (let i = 0, p = 0; i < area.length; i++, p += 4) {
        if (area[i]) {
            total++;
            counts[
                ((data[p] >> 2) * SIDE + (data[p + 1] >> 2)) * SIDE +
                    (data[p + 2] >> 2)
            ]++;
        }
    }

    const near = (bin: number, each: (bin: number) => void) => {
        for (let r = -1; r <= 1; r++) {
            for (let g = -1; g <= 1; g++) {
                for (let b = -1; b <= 1; b++) {
                    const at = bin + (r * SIDE + g) * SIDE + b;
                    if (at >= 0 && at < counts.length) each(at);
                }
            }
        }
    };
    const found: number[][] = [];

    while (found.length < 12) {
        const top = counts.indexOf(counts.reduce((a, b) => Math.max(a, b), 0));
        let sum = 0;
        const mean = [0, 0, 0];
        near(top, (bin) => {
            const n = counts[bin];
            sum += n;
            mean[0] += n * (Math.floor(bin / SIDE / SIDE) * 4 + 2);
            mean[1] += n * ((Math.floor(bin / SIDE) % SIDE) * 4 + 2);
            mean[2] += n * ((bin % SIDE) * 4 + 2);
            counts[bin] = 0;
        });

        if (sum < total * 0.008) {
            break;
        }

        const colour = mean.map((value) => value / sum);

        // The edge of a colour that was already found is not another colour.
        if (
            !found.some((c) => c.every((v, k) => Math.abs(v - colour[k]) < 8))
        ) {
            found.push(colour);
        }
    }

    return found;
}

/**
 * Splits what walls do not divide, such as a ground floor, by the colour of its
 * floors. Cars, letters and lines go to the floor around them.
 */
function splitByFloor(
    data: Pixels['data'],
    ground: Mask,
    grid: Grid,
    wall: number,
): Int32Array[] {
    const { w } = grid;
    const grass = new Uint8Array(ground.length);
    const tar = new Uint8Array(ground.length);

    for (let i = 0, p = 0; i < grass.length; i++, p += 4) {
        const colour = [data[p], data[p + 1], data[p + 2]];
        grass[i] = +isGrass(colour);
        tar[i] = +(isRoad(colour) && colour[0] > 150);
    }

    const fill = (mask: Mask, r: number) =>
        spread(spread(mask, grid, r, 1), grid, r, 0);
    const blades = Math.max(2, Math.round(wall * 0.5));
    const lawn = open(fill(grass, blades), grid, blades);
    const area = ground.map((v, p) => v & (1 - lawn[p]));

    // A road runs across the whole picture, with its name and arrows on it.
    for (const pixels of components(open(tar, grid, blades), grid)) {
        const { from, to, low, high } = box(pixels, w);

        if (to - from > w * 0.9) {
            const inRow = new Uint32Array(high + 1);
            for (const p of pixels) inRow[Math.floor(p / w)]++;

            for (let y = low; y <= high; y++) {
                if (inRow[y] > w * 0.5) area.fill(0, y * w, (y + 1) * w);
            }
        }
    }

    const colours = floorColours(data, area).filter((c) => !isGrass(c));
    const near = [2, -2, 2 * w, -2 * w];
    const kind = new Uint8Array(area.length);

    for (let i = 0, p = 0; i < area.length; i++, p += 4) {
        if (!area[i]) continue;

        // A floor is even. The sides of a car are not.
        if (near.some((n) => Math.abs(data[p + n * 4] - data[p]) > 5)) continue;
        let best = 11;

        colours.forEach((colour, k) => {
            const off = Math.max(
                Math.abs(data[p] - colour[0]),
                Math.abs(data[p + 1] - colour[1]),
                Math.abs(data[p + 2] - colour[2]),
            );

            if (off < best) {
                best = off;
                kind[i] = k + 1;
            }
        });
    }

    const label = new Uint8Array(area.length);
    const small: [number, Int32Array][] = [];
    const outdoors = colours.map(isRoad);

    // Tiles join across the lines between them into one floor. The odd patch of the
    // same colour in a car stays alone, and is too small to count.
    colours.forEach((_, k) => {
        const tiles = open(
            kind.map((v) => +(v === k + 1)),
            grid,
            Math.max(1, Math.round(wall * 0.15)),
        );
        const joint = 2 + Math.max(1, Math.round(wall * 0.25));
        const patches = spread(spread(tiles, grid, joint, 1), grid, joint, 0);

        for (const pixels of components(patches, grid)) {
            // Cars are as grey as a road, but smaller.
            const isLarge =
                pixels.length >= wall * wall * (isRoad(colours[k]) ? 300 : 30);

            if (isLarge) {
                for (const p of pixels) label[p] = k + 1;
            } else if (
                !isRoad(colours[k]) &&
                pixels.length >= wall * wall * 12
            ) {
                small.push([k + 1, pixels]);
            }
        }
    });

    const seen = label.slice();

    // A floor on both sides of a car goes on underneath it.
    const under = new Uint8Array(area.length);
    const across = Math.round(wall * 8);
    colours.forEach((_, k) => {
        if (outdoors[k]) return;
        const own = label.map((v) => +(v === k + 1));

        if (own.includes(1)) {
            spread(spread(own, grid, across, 1), grid, across, 0).forEach(
                (v, p) => {
                    // Claimed by two floors: decided by distance, below.
                    if (v) under[p] = under[p] ? 255 : k + 1;
                },
            );
        }
    });
    under.forEach((v, p) => {
        if (v && v < 255 && area[p] && !label[p]) label[p] = v;
    });

    const visible = seen.slice();
    const floors = new Set(seen);

    for (const [k, pixels] of small) {
        const { from, to, low, high } = box(pixels, w);
        const isBlock =
            pixels.length > (to - from + 1) * (high - low + 1) * 0.6;

        // The shine on a car is a curved streak in a colour that no floor has.
        if (!floors.has(k) && !isBlock) continue;

        for (const p of pixels) {
            label[p] ||= k;
            visible[p] ||= k;
        }
    }

    const grow = () => {
        const queue = new Int32Array(area.length);
        let size = 0;
        label.forEach((v, p) => {
            // A road is where it is seen, not under cars.
            if (v && !outdoors[v - 1]) queue[size++] = p;
        });

        for (let i = 0; i < size; i++) {
            const p = queue[i];
            const x = p % w;

            for (const next of [
                x > 0 ? p - 1 : -1,
                x < w - 1 ? p + 1 : -1,
                p - w,
                p + w,
            ]) {
                if (area[next] && !label[next]) {
                    label[next] = label[p];
                    queue[size++] = next;
                }
            }
        }
    };
    const pieces = (k: number) =>
        components(
            label.map((v) => +(v === k + 1)),
            grid,
        );

    grow();
    // Floors have straight edges: narrow tongues, as around a car, go to the floor beside them.
    const broad = new Uint8Array(area.length);
    colours.forEach((_, k) => {
        const own = label.map((v) => +(v === k + 1));
        const wide = open(own, grid, Math.round(wall * 3));
        const narrow = open(own, grid, Math.round(wall * 1.8));
        // What can be seen clearly is no tongue.
        const clear = open(
            seen.map((v) => +(v === k + 1)),
            grid,
            Math.round(wall * 1.8),
        );

        for (const pixels of components(own, grid)) {
            const isWide = pixels.some((p) => wide[p]);

            if (!isWide && !pixels.some((p) => narrow[p])) continue;
            const keep = isWide ? wide : own;
            for (const p of pixels) if (keep[p] | clear[p]) broad[p] = k + 1;
        }
    });
    label.set(broad);
    grow();
    // Small leftovers join the floor around them.
    colours.forEach((_, k) => {
        for (const pixels of pieces(k)) {
            if (pixels.length < wall * wall * 36) {
                for (const p of pixels) label[p] = 0;
            }
        }
    });
    grow();

    // A patch with another floor nearly all around it is the roof of a car.
    colours.forEach((_, k) => {
        for (const pixels of pieces(k)) {
            if (pixels.length > wall * wall * 400) continue;
            let edge = 0;
            let open = 0;

            for (const p of pixels) {
                for (const next of [p - 1, p + 1, p - w, p + w]) {
                    if (label[next] !== k + 1) {
                        edge++;
                        open += +(label[next] > 0);
                    }
                }
            }

            if (open > edge * 0.5) {
                for (const p of pixels) label[p] = 0;
            }
        }
    });
    grow();

    // Straight edges again, where a car covers the line between two floors.
    colours.forEach((_, k) => {
        if (outdoors[k]) return;
        const own = label.map((v) => +(v === k + 1));

        if (own.includes(1)) {
            spread(spread(own, grid, across, 1), grid, across, 0).forEach(
                (v, p) => {
                    if (v && area[p] && !seen[p]) label[p] = k + 1;
                },
            );
        }
    });

    continueEdges(
        label,
        visible.map((v, p) => (v === label[p] ? v : 0)),
        area,
        grid,
        wall,
    );

    return colours.flatMap((_, k) => (outdoors[k] ? [] : pieces(k)));
}

/**
 * Continues the straight line between two floors under the cars that cover it.
 * What is covered goes to the floor that is seen around it on its side of the line.
 */
function continueEdges(
    label: Uint8Array,
    seen: Uint8Array,
    area: Mask,
    grid: Grid,
    wall: number,
) {
    const { w, h } = grid;
    const gap = Math.round(wall * 3);
    const letters = Math.round(wall * 1.5);

    // Letters stay with the floor they are written on.
    for (const k of new Set(seen)) {
        if (!k) continue;
        const own = seen.map((v) => +(v === k));
        spread(spread(own, grid, letters, 1), grid, letters, 0).forEach(
            (v, p) => {
                if (v && label[p] === k) seen[p] = k;
            },
        );
    }

    const lines = new Uint8Array(area.length);

    for (const [step, length, count, stride] of [
        [w, h, w, 1],
        [1, w, h, w],
    ]) {
        const edges = new Uint32Array(length);

        for (let line = 0; line < count; line++) {
            let last = -1;

            for (let at = 0; at < length; at++) {
                const v = seen[line * stride + at * step];
                if (!v) continue;

                if (
                    last >= 0 &&
                    at - last <= gap &&
                    v !== seen[line * stride + last * step]
                ) {
                    edges[(at + last + 1) >> 1]++;
                }

                last = at;
            }
        }

        const sums = edges.map(
            (v, at) => v + (edges[at - 1] ?? 0) + (edges[at + 1] ?? 0),
        );
        sums.forEach((sum, at) => {
            const around = sums.subarray(Math.max(0, at - gap), at + gap + 1);

            if (sum < wall * 6 || around.some((v) => v > sum)) return;

            for (let line = 0; line < count; line++) {
                lines[line * stride + at * step] = 1;
            }
        });
    }

    // A small room, such as a guard's, is mostly hidden by its own name.
    for (const k of new Set(label)) {
        if (!k) continue;
        const small = new Uint8Array(area.length);

        for (const pixels of components(
            label.map((v) => +(v === k)),
            grid,
        )) {
            if (pixels.length > wall * wall * 300) continue;
            for (const p of pixels) small[p] = 1 - lines[p];
        }

        const core = open(small, grid, Math.round(wall * 1.2));

        for (const pixels of components(core, grid)) {
            const size = pixels.length / wall / wall;
            if (size < 20 || size > 150) continue;
            for (const p of pixels) seen[p] = k;
        }
    }

    const covered = area.map((v, p) => +(v && !seen[p] && !lines[p]));

    for (const pixels of components(covered, grid)) {
        const votes = new Uint32Array(256);

        for (const p of pixels) {
            for (const next of [p - 1, p + 1, p - w, p + w])
                votes[seen[next]]++;
        }

        votes[0] = 0;
        const most = votes.reduce((a, b) => Math.max(a, b), 0);

        // Without a clear answer the nearest floor stays.
        if (most > votes.reduce((a, b) => a + b, 0) * 0.75) {
            for (const p of pixels) label[p] = votes.indexOf(most);
        }
    }
}

/** Puts a small room together again where a doubtful doorway cut it in two. */
function rejoin(
    areas: Int32Array[],
    doorways: Strip[],
    walls: Mask,
    grid: Grid,
    wall: number,
): Int32Array[] {
    const { w, h } = grid;
    const all = [...areas];
    const owner = new Int32Array(w * h).fill(-1);
    all.forEach((area, k) => area.forEach((p) => (owner[p] = k)));
    const reach = Math.round(wall * 1.5);

    for (const { left, right, top, bottom, isDoubtful } of doorways) {
        const x = (left + right) >> 1;
        const y = (top + bottom) >> 1;
        const level = right - left >= bottom - top;
        const at = (px: number, py: number) =>
            px >= 0 && px < w && py >= 0 && py < h ? owner[py * w + px] : -1;
        const a = level ? at(x, top - reach) : at(left - reach, y);
        const b = level ? at(x, bottom + reach) : at(right + reach, y);

        if (a < 0 || b < 0 || a === b) continue;

        // A real doorway has wall beside it. Without any, this is the middle of a room.
        const [one, two] = [box(all[a], w), box(all[b], w)];
        const start = level
            ? Math.max(one.from, two.from)
            : Math.max(one.low, two.low);
        const end = level
            ? Math.min(one.to, two.to)
            : Math.min(one.high, two.high);
        const length = end - start + 1;
        const isWall = (i: number) =>
            walls[level ? y * w + start + i : (start + i) * w + x] === 1;
        // Real wall reaches the sides of the room. A piece on its own is lettering.
        const stub = (at: (i: number) => number) => {
            let i = 0;
            while (i < wall / 2 && !isWall(at(i))) i++;
            const first = i;
            while (i < length && isWall(at(i))) i++;
            return i - first;
        };
        let solid = 0;
        for (let i = 0; i < length; i++) solid += Number(isWall(i));
        const beside = stub((i) => i) + stub((i) => length - 1 - i);
        const isWholeSide = beside < length * 0.1 && solid < length * 0.3;
        const size = (all[a].length + all[b].length) / wall / wall;
        // No room is this tiny.
        const isTiny =
            Math.min(all[a].length, all[b].length) < wall * wall * 36;

        if (size > (isWholeSide ? 400 : 250)) continue;
        if (!isDoubtful && !isTiny && !isWholeSide) continue;

        const both = new Uint8Array(w * h);
        for (const p of all[a]) both[p] = 1;
        for (const p of all[b]) both[p] = 1;
        const filled = spread(spread(both, grid, reach, 1), grid, reach, 0).map(
            (v, p) => v & (both[p] | (1 - walls[p])),
        );
        const [joined] = components(filled, grid).sort(
            (m, n) => n.length - m.length,
        );
        const { from, to, low, high } = box(joined, w);

        // A real wall still stands between them.
        if (joined.length < (all[a].length + all[b].length) * 0.95) continue;

        // The two halves of a room make a rectangle.
        if (joined.length < (to - from + 1) * (high - low + 1) * 0.82) continue;

        for (const p of all[b]) owner[p] = a;
        all[a] = joined;
        all[b] = new Int32Array();
        for (const p of joined) owner[p] = a;
    }

    return all.filter((area) => area.length > 0);
}

/** Every browser shrinks a picture differently, so that is done here: each pixel is the average of what it covers. */
function shrink({ data, width, height }: Pixels): Pixels {
    const scale = Math.max(width, height) / MAX_SIDE;
    if (scale <= 1) return { data, width, height };
    const w = Math.round(width / scale);
    const h = Math.round(height / scale);
    const across = average(data, width, height, w);
    const turned = average(across, height, w, h);

    return { data: new Uint8ClampedArray(turned), width: w, height: h };
}

/** Averages each row down to `size` pixels, and turns the picture on its side. */
function average(
    data: ArrayLike<number>,
    width: number,
    height: number,
    size: number,
): Float32Array {
    const out = new Float32Array(size * height * 4);
    const step = width / size;

    for (let i = 0; i < size; i++) {
        const from = i * step;
        const to = Math.min(width, from + step);

        for (let x = Math.floor(from); x < to; x++) {
            const share = (Math.min(x + 1, to) - Math.max(x, from)) / step;

            for (let y = 0; y < height; y++) {
                const p = (y * width + x) * 4;
                const q = (i * height + y) * 4;
                for (let k = 0; k < 4; k++) out[q + k] += data[p + k] * share;
            }
        }
    }

    return out;
}

/** Corners are fractions (0 to 1) of the image, as the floor plan stores them. */
export function detectRooms(picture: Pixels): Point[][] {
    const pixels = shrink(picture);
    const { grid, wall, closed, walls, white, doorways } = analyse(pixels);
    const { w, h } = grid;

    // Outside the building: the white paper reached from the edge of the picture.
    const paper = new Uint8Array(w * h);

    for (let i = 0; i < paper.length; i++) {
        paper[i] = white[i] & (1 - closed[i]);
    }

    const free = new Uint8Array(w * h).fill(1);

    for (const pixelsOf of components(paper, grid)) {
        const atEdge = pixelsOf.some((p) => {
            const x = p % w;

            return x === 0 || x === w - 1 || p < w || p >= w * (h - 1);
        });

        if (atEdge) {
            for (const p of pixelsOf) free[p] = 0;
        }
    }

    for (let i = 0; i < free.length; i++) {
        free[i] &= 1 - closed[i];
    }

    const nearWall = spread(closed, grid, Math.round(wall * 0.6), 1);
    const smallest = wall * wall * 36;
    const smooth = Math.round(wall * 0.9);

    /** How much of an area's edge runs along a wall. */
    const walled = (area: Int32Array) => {
        const inside = new Uint8Array(w * h);
        for (const p of area) inside[p] = 1;
        let edge = 0;
        let along = 0;

        for (const p of area) {
            if (
                !inside[p - 1] ||
                !inside[p + 1] ||
                !inside[p - w] ||
                !inside[p + w]
            ) {
                edge++;
                along += nearWall[p];
            }
        }

        return along / edge;
    };
    /** Spaces this large, or open to both sides of the picture, hold more than one room. */
    const isOpen = (area: Int32Array) => {
        const margin = wall * 2;

        return (
            area.length > w * h * 0.4 ||
            (area.some((p) => p % w < margin) &&
                area.some((p) => p % w > w - margin))
        );
    };
    /** Part lawn, part floor: more than one space. */
    const hasLawn = (area: Int32Array) => {
        const lawn = area.filter((p) =>
            isGrass([...pixels.data.subarray(p * 4, p * 4 + 3)]),
        ).length;

        return lawn > area.length * 0.05 && lawn < area.length * 0.6;
    };
    const meanColour = (area: Int32Array) =>
        [0, 1, 2].map(
            (k) =>
                area.reduce((sum, p) => sum + pixels.data[p * 4 + k], 0) /
                area.length,
        );
    const rooms: Int32Array[] = [];
    const enclosed: Int32Array[] = [];
    const taken = new Uint8Array(w * h);

    for (const area of components(open(free, grid, smooth), grid)) {
        if (area.length < wall * wall * 6) continue;

        if (!isOpen(area) && walled(area) > 0.35 && !hasLawn(area)) {
            enclosed.push(area);
        }
    }

    for (const area of rejoin(enclosed, doorways, walls, grid, wall)) {
        if (area.length < smallest) continue;
        for (const p of area) taken[p] = 1;
        if (!isGrass(meanColour(area))) rooms.push(area);
    }

    // What is left is open floor, where only the certain doorways count.
    for (const { left, right, top, bottom, isDoubtful } of doorways) {
        if (!isDoubtful) continue;

        for (let y = top; y <= bottom; y++) {
            for (let x = left; x <= right; x++) {
                free[y * w + x] |= 1 - walls[y * w + x];
            }
        }
    }

    const around = spread(taken, grid, smooth, 1);
    const rest = free.map((v, p) => v & (1 - around[p]));

    // Half the size is enough for floors, and four times as fast.
    const half = { w: w >> 1, h: h >> 1 };
    const small = new Uint8Array(half.w * half.h);
    const colours = new Uint8Array(half.w * half.h * 4);

    for (let i = 0; i < small.length; i++) {
        const p = (Math.floor(i / half.w) * w + (i % half.w)) * 2;
        small[i] = rest[p];

        for (let k = 0; k < 3; k++) colours[i * 4 + k] = pixels.data[p * 4 + k];
    }

    for (const piece of splitByFloor(colours, small, half, wall / 2)) {
        const mask = new Uint8Array(w * h);

        for (const i of piece) {
            const p = (Math.floor(i / half.w) * w + (i % half.w)) * 2;

            for (const q of [p, p + 1, p + w, p + w + 1]) mask[q] = rest[q];
        }

        // Nothing goes on past the picture: a narrow strip along its edge is a fence.
        mask.fill(0, 0, w);
        mask.fill(0, w * (h - 1));
        for (let y = 0; y < h; y++) mask[y * w] = mask[y * w + w - 1] = 0;

        rooms.push(
            ...components(open(mask, grid, smooth), grid).filter(
                (area) => area.length >= smallest,
            ),
        );
    }

    return rooms
        .map((area) => corners(area, grid, wall))
        .filter((points) => points.length >= 4 && points.length <= 40)
        .sort((a, b) => a[0][1] - b[0][1] || a[0][0] - b[0][0]);
}

/** Whether a point lies inside a shape. */
export function contains(shape: Point[], [x, y]: Point): boolean {
    let inside = false;

    for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
        const [ax, ay] = shape[i];
        const [bx, by] = shape[j];

        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
            inside = !inside;
        }
    }

    return inside;
}

/** Whether a good part of a shape is already covered by other shapes. */
export function isCovered(shape: Point[], others: Point[][]): boolean {
    const xs = shape.map(([x]) => x);
    const ys = shape.map(([, y]) => y);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
    let total = 0;
    let covered = 0;

    for (let i = 0.5; i < 20; i++) {
        for (let j = 0.5; j < 20; j++) {
            const point: Point = [
                left + (width * i) / 20,
                top + (height * j) / 20,
            ];

            if (contains(shape, point)) {
                total++;
                covered += +others.some((other) => contains(other, point));
            }
        }
    }

    return covered > total * 0.3;
}

/**
 * One shape around two neighbours, including the wall or doorway between them.
 * Null when they are not next to each other.
 */
export function joinRooms(
    a: Point[],
    b: Point[],
    width: number,
    height: number,
): Point[] | null {
    const scale = 800 / Math.max(width, height);
    const grid = {
        w: Math.round(width * scale),
        h: Math.round(height * scale),
    };
    const both = new Uint8Array(grid.w * grid.h);

    for (let i = 0; i < both.length; i++) {
        const point: Point = [
            ((i % grid.w) + 0.5) / grid.w,
            (Math.floor(i / grid.w) + 0.5) / grid.h,
        ];
        both[i] = +(contains(a, point) || contains(b, point));
    }

    // Fill the gap between them, no wider than needed.
    for (let r = 1; r <= 16; r++) {
        const filled = spread(spread(both, grid, r, 1), grid, r, 0);
        const found = components(filled, grid);

        if (found.length === 1) {
            const points = corners(found[0], grid, 4);

            return points.length >= 3 && points.length <= 40 ? points : null;
        }
    }

    return null;
}
