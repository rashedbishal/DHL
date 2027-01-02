import letters from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import engine from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import worker from 'tesseract.js/dist/worker.min.js?url';
import type { Point } from './detect-rooms';
import { contains } from './detect-rooms';
import type { Size } from './room-text';
import { checkSizes, roomName, roomSize } from './room-text';

/** Small letters are read better when the plan is enlarged. The second look is closer. */
const LONGEST_SIDES = [3200, 6400];
const MARGIN = 20;

/** One room cut out of the plan, on white paper. */
function cutOut(
    image: HTMLImageElement,
    points: Point[],
    longestSide: number,
): HTMLCanvasElement {
    const scale =
        longestSide / Math.max(image.naturalWidth, image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const corners = points.map(([x, y]) => [x * width, y * height]);
    const left = Math.min(...corners.map(([x]) => x)) - MARGIN;
    const top = Math.min(...corners.map(([, y]) => y)) - MARGIN;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(...corners.map(([x]) => x)) - left + MARGIN;
    canvas.height = Math.max(...corners.map(([, y]) => y)) - top + MARGIN;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.beginPath();
    corners.forEach(([x, y]) => context.lineTo(x - left, y - top));
    context.clip();
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, -left, -top, width, height);

    return canvas;
}

/**
 * Reads the names and sizes written in the rooms of a floor plan. Runs in the
 * browser with files from this website only. What cannot be read well stays empty.
 */
export async function readRooms(
    url: string,
    rooms: Point[][],
    onProgress: (room: number) => void,
): Promise<{ label: string; size: string | null }[]> {
    const image = new Image();
    image.src = url;
    const [{ createWorker, PSM }] = await Promise.all([
        import('tesseract.js'),
        image.decode(),
    ]);
    const absolute = (path: string) => new URL(path, import.meta.url).href;
    let fail: (reason: unknown) => void = () => {};
    const failure = new Promise<never>((_, reject) => (fail = reject));
    // The reader does not always say that it failed.
    const limit = setTimeout(() => fail(new Error('Too slow')), 90_000);
    const starting = createWorker('eng', 1, {
        workerPath: absolute(worker),
        corePath: absolute(engine),
        // It adds "/eng.traineddata.gz". After a # that changes nothing.
        langPath: `${absolute(letters)}#`,
        cacheMethod: 'none',
        // With `vp dev` the scripts come from another address, which a worker may not.
        workerBlobURL: import.meta.env.DEV,
        errorHandler: (reason) => fail(reason),
    });

    try {
        return await Promise.race([read(), failure]);
    } finally {
        clearTimeout(limit);
        void starting.then((reader) => reader.terminate()).catch(() => {});
    }

    async function read() {
        const reader = await starting;
        await reader.setParameters({
            tessedit_pageseg_mode: PSM.SPARSE_TEXT,
            user_defined_dpi: '200',
        });
        const lines = async (canvas: HTMLCanvasElement) => {
            const { data } = await reader.recognize(
                canvas,
                {},
                { blocks: true },
            );

            return (data.blocks ?? [])
                .flatMap((block) => block.paragraphs)
                .flatMap((paragraph) => paragraph.lines)
                .filter((line) => line.confidence > 30);
        };
        const found = rooms.map((points) => ({
            points,
            label: '',
            sizes: [] as Size[],
        }));

        for (const [i, room] of found.entries()) {
            onProgress(i + 1);

            for (const longestSide of LONGEST_SIDES) {
                if (room.label && room.sizes.length > 0) break;
                const text = (
                    await lines(cutOut(image, room.points, longestSide))
                )
                    .map((line) => line.text.trim())
                    .join(' | ');
                const size = roomSize(text);
                room.label ||= roomName(text);
                if (size) room.sizes.push(size);
            }
        }

        // A name that crosses the edge of its room can only be read on the whole page.
        if (found.some(({ label }) => !label)) {
            const page = cutOut(
                image,
                [
                    [0, 0],
                    [1, 0],
                    [1, 1],
                    [0, 1],
                ],
                LONGEST_SIDES[0],
            );

            for (const { text, bbox } of await lines(page)) {
                const middle: Point = [
                    ((bbox.x0 + bbox.x1) / 2 - MARGIN) /
                        (page.width - MARGIN * 2),
                    ((bbox.y0 + bbox.y1) / 2 - MARGIN) /
                        (page.height - MARGIN * 2),
                ];
                const room = found.find(
                    ({ points, label }) => !label && contains(points, middle),
                );
                if (room) room.label = roomName(text);
            }
        }

        const candidates = found.flatMap(({ points, sizes }, room) =>
            sizes.map((size) => ({ room, points, size })),
        );
        const checked = checkSizes(
            candidates,
            image.naturalWidth,
            image.naturalHeight,
        );

        return found.map(({ label }, i) => ({
            label,
            size:
                checked.find((size, k) => size && candidates[k].room === i) ??
                null,
        }));
    }
}
