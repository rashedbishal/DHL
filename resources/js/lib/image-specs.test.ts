import { describe, expect, it } from 'vite-plus/test';
import { describeImage, IMAGE_SPECS } from './image-specs';

const check = (width: number, height: number) =>
    describeImage('a.webp', width, height, IMAGE_SPECS.projectThumbnail);

describe('describeImage', () => {
    it('accepts an image of the recommended shape and size', () => {
        expect(check(1200, 1600)).toBeNull();
    });

    it('warns that a wrong shape is cropped', () => {
        expect(check(1600, 1600)).toContain('cropped');
    });

    it('warns that a small image may look soft', () => {
        expect(check(600, 800)).toContain('soft');
    });
});
