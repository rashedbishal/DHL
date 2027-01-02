import { useState } from 'react';

/** A recommended size for an upload slot; its ratio is width / height. */
type Shape = { name: string; width: number; height: number };

export type ImageSpec = {
    shapes: Shape[];
    /** `cover` crops to fill the frame; `blur` shows it whole with blurred bands; `whole` takes any shape. */
    fit: 'cover' | 'blur' | 'whole';
    /** Only this shape is accepted; the server checks it too (BuildingPhoto). */
    exact?: boolean;
    /** Where it appears, e.g. "on project cards". */
    where: string;
};

/** Every building photo is shown in one shape: --aspect-photo in app.css. */
const PHOTO = { name: '3:4 portrait', width: 1500, height: 2000 };
const WIDE = { name: '16:9', width: 1920, height: 1080 };

/** The recommended size of every admin image upload. */
export const IMAGE_SPECS = {
    projectGallery: {
        shapes: [PHOTO],
        fit: 'cover',
        exact: true,
        where: 'on the project page',
    },
    projectThumbnail: {
        shapes: [PHOTO],
        fit: 'cover',
        exact: true,
        where: 'on project cards',
    },
    floorPlan: {
        shapes: [
            { name: '5:4', width: 2400, height: 1920 },
            { name: '1:1 square', width: 2400, height: 2400 },
            { name: '5:7 portrait', width: 1680, height: 2400 },
        ],
        fit: 'whole',
        where: 'in the floor plan viewer',
    },
    carousel: {
        shapes: [PHOTO],
        fit: 'cover',
        exact: true,
        where: 'in the home page banner',
    },
    media: {
        shapes: [{ name: '1.91:1', width: 1200, height: 630 }],
        fit: 'cover',
        where: 'on the media coverage cards',
    },
    gallery: {
        shapes: [
            { name: '16:9 landscape', width: 1920, height: 1080 },
            { name: '4:5 portrait', width: 1080, height: 1350 },
        ],
        fit: 'whole',
        where: 'in the gallery',
    },
    popup: {
        shapes: [
            { name: '1:1 square', width: 800, height: 800 },
            { name: '3:4 portrait', width: 600, height: 800 },
        ],
        fit: 'cover',
        where: 'in the pop-up',
    },
    aboutHero: {
        shapes: [WIDE],
        fit: 'cover',
        where: 'as the About page background',
    },
    aboutStory: {
        shapes: [{ name: '6:5', width: 1200, height: 1000 }],
        fit: 'cover',
        where: 'in the About page "Our Story" section',
    },
    mdPhoto: {
        shapes: [{ name: '4:5 portrait', width: 1080, height: 1350 }],
        fit: 'cover',
        where: "in the About page's Managing Director section",
    },
    careerHero: {
        shapes: [WIDE],
        fit: 'cover',
        where: 'as the Career page background',
    },
    director: {
        shapes: [{ name: '4:5 portrait', width: 1080, height: 1350 }],
        fit: 'cover',
        where: 'on the directors pages',
    },
    testimonial: {
        shapes: [{ name: '1:1 square', width: 400, height: 400 }],
        fit: 'cover',
        where: 'in the round testimonial photo',
    },
} satisfies Record<string, ImageSpec>;

export const recommendedText = (spec: ImageSpec): string =>
    (spec.exact ? 'Must be 3:4 upright, best ' : 'Recommended ') +
    spec.shapes
        .map((s) => `${s.width} × ${s.height} px (${s.name})`)
        .join(' or ');

/** One percent, for the rounding when a large photo is made smaller. */
const EXACT_TOLERANCE = 0.01;
const RATIO_TOLERANCE = 0.03;
const SIZE_TOLERANCE = 0.02;

/** The problems with one image for a slot, as a sentence; null when it fits. */
export function describeImage(
    fileName: string,
    width: number,
    height: number,
    spec: ImageSpec,
): string | null {
    const ratio = width / height;
    const distance = (s: Shape) => Math.abs(s.width / s.height - ratio);
    const shape = spec.shapes.reduce((best, s) =>
        distance(s) < distance(best) ? s : best,
    );
    const target = shape.width / shape.height;
    const wrongShape =
        spec.fit !== 'whole' &&
        Math.abs(ratio - target) / target > RATIO_TOLERANCE;
    const tooSmall =
        width < shape.width * (1 - SIZE_TOLERANCE) ||
        height < shape.height * (1 - SIZE_TOLERANCE);

    if (!wrongShape && !tooSmall) {
        return null;
    }

    const effects: string[] = [];

    if (wrongShape) {
        const wider = ratio > target;
        effects.push(
            spec.fit === 'blur'
                ? `${spec.where} it will show with blurred bands ${wider ? 'above and below it' : 'at the sides'}`
                : `${spec.where} its ${wider ? 'left and right' : 'top and bottom'} edges will be cropped to fill the frame`,
        );
    }

    if (tooSmall) {
        effects.push(
            `${wrongShape ? 'it' : spec.where + ' it'} may look soft because it is smaller than recommended`,
        );
    }

    const sentence = effects.join(', and ');

    return (
        `${fileName} is ${width} × ${height} (ratio ${ratio.toFixed(2)}). ` +
        `${recommendedText(spec)}. ` +
        sentence.charAt(0).toUpperCase() +
        sentence.slice(1) +
        '.'
    );
}

const readSize = (file: File) =>
    new Promise<{ width: number; height: number } | null>((resolve) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            resolve({
                width: image.naturalWidth,
                height: image.naturalHeight,
            });
            URL.revokeObjectURL(url);
        };
        image.onerror = () => {
            resolve(null);
            URL.revokeObjectURL(url);
        };
        image.src = url;
    });

/** Why a slot with one exact shape refuses a picture; null when it fits. */
export function refuseShape(
    fileName: string,
    width: number,
    height: number,
    spec: ImageSpec,
): string | null {
    const [shape] = spec.shapes;
    const target = shape.width / shape.height;

    return spec.exact &&
        Math.abs(width / height - target) / target > EXACT_TOLERANCE
        ? `${fileName} is ${width} × ${height} px. Building photos must be 3:4 upright, for example ${shape.width} × ${shape.height} px. Crop the photo to 3:4 and choose it again.`
        : null;
}

/** The first refusal among the picked files. */
export async function findWrongShape(
    files: File[],
    spec: ImageSpec,
): Promise<string | null> {
    if (!spec.exact) return null;

    const refusals = await Promise.all(
        files.map(async (file) => {
            const size = await readSize(file);

            return size
                ? refuseShape(file.name, size.width, size.height, spec)
                : null;
        }),
    );

    return refusals.find(Boolean) ?? null;
}

/** Warns about picked images that don't match their slot; never blocks. */
export function useImageSizeCheck(spec: ImageSpec) {
    const [warnings, setWarnings] = useState<string[]>([]);

    const check = async (files: File[]) => {
        const results = await Promise.all(
            files.map(async (file) => {
                const size = await readSize(file);

                return size
                    ? describeImage(file.name, size.width, size.height, spec)
                    : null;
            }),
        );
        setWarnings(results.filter((w): w is string => w !== null));
    };

    return { warnings, check };
}
