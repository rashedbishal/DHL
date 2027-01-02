import type { Point } from './detect-rooms';

/** Large enough to see the walls, small enough to finish in a few seconds. */
const MAX_SIDE = 1600;

/** Finds the rooms in a floor plan picture, in the browser and without freezing the page. */
export async function findRooms(url: string): Promise<Point[][]> {
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(
        1,
        MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d')!;
    // Transparent parts are paper.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
    );
    const worker = new Worker(
        new URL('./detect-rooms.worker.ts', import.meta.url),
        { type: 'module' },
    );

    try {
        return await new Promise((resolve, reject) => {
            worker.onmessage = (event) => resolve(event.data);
            worker.onerror = reject;
            worker.postMessage({ data, width, height }, [data.buffer]);
        });
    } finally {
        worker.terminate();
    }
}
