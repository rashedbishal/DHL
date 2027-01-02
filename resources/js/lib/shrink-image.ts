/** Files up to this size are quick to send as they are; the server converts every image anyway. */
const SMALL_ENOUGH = 1024 * 1024;
/** The longest side any upload slot recommends. */
const MAX_SIDE = 2560;

const encode = (canvas: HTMLCanvasElement, type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));

/**
 * Makes a large photo smaller in the browser, so phone photos upload quickly.
 * Returns the original when the browser cannot do it.
 */
export async function shrinkImage(file: File): Promise<File> {
    if (file.size <= SMALL_ENOUGH) {
        return file;
    }

    try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(
            1,
            MAX_SIDE / Math.max(bitmap.width, bitmap.height),
        );
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas
            .getContext('2d')!
            .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();

        let blob = await encode(canvas, 'image/webp');

        // Safari cannot write WebP and returns a PNG instead.
        if (blob?.type !== 'image/webp') {
            blob = await encode(canvas, file.type);
        }

        if (!blob || blob.size >= file.size) {
            return file;
        }

        const name = file.name.replace(/\.[^.]+$/, '');

        return new File([blob], `${name}.${blob.type.split('/')[1]}`, {
            type: blob.type,
        });
    } catch {
        return file;
    }
}
