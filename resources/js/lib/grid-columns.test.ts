import { expect, test } from 'vite-plus/test';
import { gridColumns } from './grid-columns';

test('three blocks get three columns, four get four', () => {
    expect(gridColumns(3)).toBe('md:grid-cols-3');
    expect(gridColumns(4)).toContain('lg:grid-cols-4');
    expect(gridColumns(6)).toContain('lg:grid-cols-3');
});
