import { describe, expect, it } from 'vite-plus/test';
import { cn, toUrl } from '@/lib/utils';

describe('cn', () => {
    it('joins class names and skips falsy values', () => {
        expect(cn('px-2', false, null, undefined, 'text-sm')).toBe(
            'px-2 text-sm',
        );
    });

    it('lets later Tailwind classes win over conflicting earlier ones', () => {
        expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
        expect(cn('text-red-500', { 'text-blue-500': true })).toBe(
            'text-blue-500',
        );
    });
});

describe('toUrl', () => {
    it('returns string urls unchanged', () => {
        expect(toUrl('/properties')).toBe('/properties');
    });

    it('extracts the url from a route definition', () => {
        expect(toUrl({ url: '/admin', method: 'get' })).toBe('/admin');
    });
});
