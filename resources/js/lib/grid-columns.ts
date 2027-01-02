/**
 * Columns for a row of equal blocks, so the blocks always reach both edges:
 * three blocks never sit in a grid made for four.
 */
export function gridColumns(count: number): string {
    if (count === 3) return 'md:grid-cols-3';
    if (count === 2) return 'sm:grid-cols-2';
    if (count < 2) return '';

    return count % 4 === 0 || count % 3 === 1
        ? 'sm:grid-cols-2 lg:grid-cols-4'
        : 'sm:grid-cols-2 lg:grid-cols-3';
}
