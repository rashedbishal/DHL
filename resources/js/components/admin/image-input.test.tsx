import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vite-plus/test';
import { IMAGE_SPECS } from '@/lib/image-specs';
import { shrinkImage } from '@/lib/shrink-image';
import { ImageInput } from './image-input';

vi.mock('@/lib/shrink-image', () => ({ shrinkImage: vi.fn() }));

const onChange = vi.fn();

beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    render(
        <ImageInput
            id="photo"
            label="Photo"
            spec={IMAGE_SPECS.gallery}
            maxKb={1}
            files={[]}
            onChange={onChange}
        />,
    );
});

afterEach(() => vi.clearAllMocks());

const pick = (file: File) =>
    fireEvent.change(screen.getByLabelText('Photo'), {
        target: { files: [file] },
    });

test('a large photo is replaced by its smaller copy', async () => {
    const photo = new File(['x'.repeat(5000)], 'a.jpg', { type: 'image/jpeg' });
    const small = new File(['x'], 'a.webp', { type: 'image/webp' });
    vi.mocked(shrinkImage).mockResolvedValue(small);
    pick(photo);
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([small]));
});

test('a file that is not a photo, or stays too big, is refused', async () => {
    pick(new File(['x'], 'a.pdf', { type: 'application/pdf' }));
    await screen.findByText('Only JPG, PNG, WebP images are allowed.');

    const big = new File(['x'.repeat(5000)], 'b.jpg', { type: 'image/jpeg' });
    vi.mocked(shrinkImage).mockResolvedValue(big);
    pick(big);
    await screen.findByText(/b\.jpg is too big/);
    expect(onChange).toHaveBeenLastCalledWith([]);
});
