import type { ElementType } from 'react';

export type SectionProps<T> = {
    data: T;
    /** Heading element for the section's main heading (h1 only for an opening hero). */
    headingAs: ElementType;
    isFirst: boolean;
};
