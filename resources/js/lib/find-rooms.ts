import type { Pixels, Point } from './detect-rooms';

/** Finds the rooms in a floor plan picture, in the browser and without freezing the page. */
export async function findRooms(url: string): Promise<Point[][]> {
    const image = new Image();
    image.src = url;
    await image.decode();

    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d')!;
    // Transparent parts are paper.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0);
    const { data, width, height } = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
    );
    const pixels = { data, width, height };

    try {
        return await inWorker(pixels);
    } catch {
        // Refused when scripts come from another address, as with `vp dev`.
        return (await import('./detect-rooms')).detectRooms(pixels);
    }
}

async function inWorker(pixels: Pixels): Promise<Point[][]> {
    const worker = new Worker(
        new URL('./detect-rooms.worker.ts', import.meta.url),
        { type: 'module' },
    );

    try {
        return await new Promise((resolve, reject) => {
            worker.onmessage = (event) => resolve(event.data);
            worker.onerror = reject;
            worker.postMessage(pixels);
        });
    } finally {
        worker.terminate();
    }
}
