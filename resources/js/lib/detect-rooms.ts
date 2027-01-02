/**
 * Finds the rooms in a floor plan drawing. It runs in the admin's browser, so the
 * server does no work.
 *
 * How it works: find the walls, close the doors and windows in them, and every
 * space that is still enclosed is a room.
 */
export type Point = [number, number];
export type Pixels = {
    data: Uint8ClampedArray | Uint8Array;
    width: number;
    height: number;
};

type Mask = Uint8Array;
type Grid = { w: number; h: number };
type Segment = { from: number; to: number; low: number; high: number };

/** The same grid seen with rows and columns swapped, so one routine serves both directions. */
const transpose = (mask: Mask, { w, h }: Grid): Mask => {
    const out = new Uint8Array(mask.length);

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            out[x * h + y] = mask[y * w + x];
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
            let last = -Infinity;
            const row = y * w;

            for (let x = 0; x < w; x++) {
                if (source[row + x] === value) {
                    last = x;
                }

                out[row + x] = x - last <= r ? value : 1 - value;
            }

            last = Infinity;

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

/** The straight pieces of a mask of horizontal walls. */
function segments(mask: Mask, grid: Grid, wall: number): Segment[] {
    return components(mask, grid)
        .map((pixels) => {
            let from = Infinity,
                to = 0,
                low = Infinity,
                high = 0;

            for (const p of pixels) {
                const x = p % grid.w;
                const y = (p - x) / grid.w;
                from = Math.min(from, x);
                to = Math.max(to, x);
                low = Math.min(low, y);
                high = Math.max(high, y);
            }

            return { from, to, low, high };
        })
        .filter(
            (s) => s.to - s.from >= wall * 0.8 && s.high - s.low < wall * 2.2,
        );
}

/**
 * Closes doors: looks along the row from the end of each wall to the next wall.
 * `along` are the walls that run this way, `across` the ones that run the other way.
 */
function closeDoors(
    along: Segment[],
    across: Segment[],
    walls: Mask,
    { w, h }: Grid,
    wall: number,
    out: Mask,
) {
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
}

/** Closes windows and sliding doors: thin parallel lines that run from wall to wall. */
function closeWindows(
    shade: Uint8Array,
    walls: Mask,
    grid: Grid,
    wall: number,
    out: Mask,
) {
    const { w, h } = grid;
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
    const paired = new Uint8Array(w * h);

    for (let x = 0; x < w; x++) {
        for (let y = reach; y < h - reach; y++) {
            let lines = 0;

            for (let i = y - reach; i <= y + reach; i++) {
                lines += +(thin[i * w + x] && !thin[(i - 1) * w + x]);
            }

            paired[y * w + x] = +(lines >= 2);
        }
    }

    const near = Math.round(wall * 0.8);

    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w;) {
            if (!paired[y * w + x]) {
                x++;
                continue;
            }

            const start = x;
            let last = x;

            // Small breaks are allowed where the lines are faint.
            while (x < w && x - last <= 3) {
                if (paired[y * w + x]) last = x;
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

    const doubleLines = best > size * 1.2;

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
        const floors = spread(
            open(grey, grid, Math.round(wall * 0.85)),
            grid,
            2,
            1,
        );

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
    closeDoors(levels, uprights, walls, grid, wall, closed);
    closeWindows(shade, walls, grid, wall, closed);
    const closedT = transpose(closed, grid);
    closeDoors(uprights, levels, wallsT, turned, wall, closedT);
    closeWindows(transpose(shade, grid), wallsT, turned, wall, closedT);

    return {
        grid,
        wall,
        doubleLines,
        walls,
        closed: transpose(closedT, turned),
        white,
    };
}

/** Corners are fractions (0 to 1) of the image, as the floor plan stores them. */
export function detectRooms(pixels: Pixels): Point[][] {
    const { grid, wall, closed, white } = analyse(pixels);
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

    return components(open(free, grid, Math.round(wall * 0.9)), grid)
        .filter((area) => {
            if (area.length < wall * wall * 28 || area.length > w * h * 0.4) {
                return false;
            }

            // A road or driveway runs from one side of the picture to the other.
            const columns = area.map((p) => p % w);
            const margin = wall * 2;

            if (
                columns.some((x) => x < margin) &&
                columns.some((x) => x > w - margin)
            ) {
                return false;
            }

            // Roads, titles and logos have no walls around them.
            const inside = new Uint8Array(w * h);
            for (const p of area) inside[p] = 1;
            let edge = 0;
            let walled = 0;

            for (const p of area) {
                if (
                    !inside[p - 1] ||
                    !inside[p + 1] ||
                    !inside[p - w] ||
                    !inside[p + w]
                ) {
                    edge++;
                    walled += nearWall[p];
                }
            }

            return walled / edge > 0.35;
        })
        .map((area) => {
            return corners(area, grid, wall);
        })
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
