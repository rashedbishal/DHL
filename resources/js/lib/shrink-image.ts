/** The server refuses images above this size (ImageOptimizer::UPLOAD_KB). */
const MAX_BYTES = 1024 * 1024;
/** Longest side and quality, tried in order until the photo fits. The first side is the longest any slot recommends. */
const STEPS = [
    [2560, 0.85],
    [2560, 0.7],
    [1920, 0.7],
    [1920, 0.5],
    [1280, 0.5],
] as const;

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
    new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, type, quality),
    );

async function draw(bitmap: ImageBitmap, maxSide: number, quality: number) {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const webp = await encode(canvas, 'image/webp', quality);

    if (webp?.type === 'image/webp') {
        return webp;
    }

    // Safari cannot write WebP. JPEG has no transparency, so put white behind it.
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);

    return encode(canvas, 'image/jpeg', quality);
}

/**
 * Makes a photo fit the upload limit in the browser, so staff can pick any photo.
 * Returns the original when it already fits or the browser cannot read it.
 */
export async function shrinkImage(file: File): Promise<File> {
    if (file.size <= MAX_BYTES) {
        return file;
    }

    try {
        const bitmap = await createImageBitmap(file);

        for (const [maxSide, quality] of STEPS) {
            const blob = await draw(bitmap, maxSide, quality);

            if (blob && blob.size <= MAX_BYTES) {
                const name = file.name.replace(/\.[^.]+$/, '');

                return new File([blob], `${name}.${blob.type.split('/')[1]}`, {
                    type: blob.type,
                });
            }
        }
    } catch {
        // Unreadable here: the size check that follows refuses it.
    }

    return file;
}
