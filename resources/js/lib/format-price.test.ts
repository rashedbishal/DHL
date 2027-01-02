import { expect, test } from 'vite-plus/test';
import { formatPrice } from './format-price';

test('prices use lakh and crore commas, and no price shows nothing', () => {
    expect(formatPrice(8500000)).toBe('BDT 85,00,000');
    expect(formatPrice(0)).toBeNull();
    expect(formatPrice(null)).toBeNull();
});
