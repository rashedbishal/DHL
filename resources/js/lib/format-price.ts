/** "BDT 85,00,000" (lakh and crore commas); null when there is no price. */
export const formatPrice = (price: number | null | undefined): string | null =>
    price ? `BDT ${price.toLocaleString('en-IN')}` : null;
