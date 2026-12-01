import { act, renderHook } from '@testing-library/react';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';
import { initializeTheme, useAppearance } from '@/hooks/use-appearance';

function mockSystemPrefersDark(dark: boolean): void {
    vi.stubGlobal(
        'matchMedia',
        vi.fn().mockImplementation((query: string) => ({
            matches: dark,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        })),
    );
}

describe('useAppearance', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.className = '';
        mockSystemPrefersDark(false);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('stores the system preference on first load', () => {
        initializeTheme();

        expect(localStorage.getItem('appearance')).toBe('system');
        expect(document.cookie).toContain('appearance=system');
        expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('switches to dark mode and persists the choice', () => {
        const { result } = renderHook(() => useAppearance());

        act(() => result.current.updateAppearance('dark'));

        expect(result.current.appearance).toBe('dark');
        expect(result.current.resolvedAppearance).toBe('dark');
        expect(localStorage.getItem('appearance')).toBe('dark');
        expect(document.cookie).toContain('appearance=dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
        expect(document.documentElement.style.colorScheme).toBe('dark');
    });

    it('switches back to light mode', () => {
        const { result } = renderHook(() => useAppearance());

        act(() => result.current.updateAppearance('dark'));
        act(() => result.current.updateAppearance('light'));

        expect(result.current.resolvedAppearance).toBe('light');
        expect(document.documentElement.classList.contains('dark')).toBe(false);
    });

    it('follows the operating system when set to system', () => {
        mockSystemPrefersDark(true);
        const { result } = renderHook(() => useAppearance());

        act(() => result.current.updateAppearance('system'));

        expect(result.current.appearance).toBe('system');
        expect(result.current.resolvedAppearance).toBe('dark');
        expect(document.documentElement.classList.contains('dark')).toBe(true);
    });
});
