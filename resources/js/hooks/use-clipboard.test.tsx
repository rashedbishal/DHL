import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { useClipboard } from '@/hooks/use-clipboard';

function mockClipboard(clipboard: Partial<Clipboard> | undefined): void {
    Object.defineProperty(navigator, 'clipboard', {
        value: clipboard,
        configurable: true,
    });
}

describe('useClipboard', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        mockClipboard(undefined);
    });

    it('copies text and remembers what was copied', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        mockClipboard({ writeText });
        const { result } = renderHook(() => useClipboard());

        let copied = false;
        await act(async () => {
            copied = await result.current[1]('RECOVERY-CODE');
        });

        expect(copied).toBe(true);
        expect(writeText).toHaveBeenCalledWith('RECOVERY-CODE');
        expect(result.current[0]).toBe('RECOVERY-CODE');
    });

    it('reports failure and clears the copied text when writing fails', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        mockClipboard({
            writeText: vi.fn().mockRejectedValue(new Error('denied')),
        });
        const { result } = renderHook(() => useClipboard());

        let copied = true;
        await act(async () => {
            copied = await result.current[1]('secret');
        });

        expect(copied).toBe(false);
        expect(result.current[0]).toBeNull();
    });

    it('reports failure when the clipboard is unavailable', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        mockClipboard(undefined);
        const { result } = renderHook(() => useClipboard());

        let copied = true;
        await act(async () => {
            copied = await result.current[1]('secret');
        });

        expect(copied).toBe(false);
        expect(result.current[0]).toBeNull();
    });
});
