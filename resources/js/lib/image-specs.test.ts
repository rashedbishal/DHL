import { describe, expect, it } from 'vite-plus/test';
import { describeImage, IMAGE_SPECS, refuseShape } from './image-specs';

const check = (width: number, height: number) =>
    describeImage('a.webp', width, height, IMAGE_SPECS.testimonial);

describe('describeImage', () => {
    it('accepts an image of the recommended shape and size', () => {
        expect(check(400, 400)).toBeNull();
    });

    it('warns that a wrong shape is cropped', () => {
        expect(check(1600, 900)).toContain('cropped');
    });

    it('warns that a small image may look soft', () => {
        expect(check(200, 200)).toContain('soft');
    });
});

describe('refuseShape', () => {
    it('takes building photos only in 3:4', () => {
        const refuse = (width: number, height: number) =>
            refuseShape('a.jpg', width, height, IMAGE_SPECS.projectGallery);
        expect(refuse(1500, 2000)).toBeNull();
        expect(refuse(1080, 1441)).toBeNull();
        expect(refuse(2000, 1500)).toContain('3:4 upright');
        expect(refuse(1080, 1350)).toContain('3:4 upright');
    });

    it('leaves other pictures alone', () => {
        expect(
            refuseShape('a.jpg', 1920, 1080, IMAGE_SPECS.gallery),
        ).toBeNull();
    });
});
