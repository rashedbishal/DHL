import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';
import { useInitials } from '@/hooks/use-initials';

function getInitials(name: string): string {
    const { result } = renderHook(() => useInitials());

    return result.current(name);
}

describe('useInitials', () => {
    it('uses the first letter of a single name', () => {
        expect(getInitials('madonna')).toBe('M');
    });

    it('uses the first and last names, ignoring middle names', () => {
        expect(getInitials('Jane Mary Doe')).toBe('JD');
    });

    it('ignores surrounding and repeated whitespace', () => {
        expect(getInitials('  jane    doe  ')).toBe('JD');
    });

    it('returns an empty string for an empty name', () => {
        expect(getInitials('')).toBe('');
        expect(getInitials('   ')).toBe('');
    });
});
