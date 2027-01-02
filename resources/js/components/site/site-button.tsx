import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SmartLink } from './smart-link';

export const siteButton = cva(
    'group/btn inline-flex items-center justify-center gap-4 rounded-full text-[0.8rem] font-medium tracking-[0.03em] uppercase transition-[background-color,color,border-color,transform] duration-300 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ivory disabled:pointer-events-none disabled:opacity-60',
    {
        variants: {
            variant: {
                solid: 'bg-action text-on-action hover:-translate-y-0.5 hover:bg-action-hover',
                accent: 'bg-action text-on-action hover:-translate-y-0.5 hover:bg-action-hover',
                light: 'bg-action text-on-action hover:-translate-y-0.5 hover:bg-action-hover',
                outline:
                    'border border-ivory/30 text-ivory hover:border-ivory hover:bg-ivory hover:text-night',
                'outline-light':
                    'border border-ivory/40 text-ivory hover:border-ivory hover:bg-ivory hover:text-night',
                link: 'h-auto rounded-none px-0 text-ivory underline decoration-ivory/40 underline-offset-[6px] hover:decoration-ivory',
            },
            size: {
                md: 'h-11 px-6',
                lg: 'h-13 px-8',
            },
        },
        compoundVariants: [{ variant: 'link', className: 'h-auto px-0' }],
        defaultVariants: { variant: 'solid', size: 'md' },
    },
);

/** Filled buttons carry the practice arrow, like the home page's pills. */
const ARROW_VARIANTS = new Set(['solid', 'accent', 'light']);

type Props = VariantProps<typeof siteButton> & {
    href: string;
    children: ReactNode;
    className?: string;
};

export function SiteButton({
    href,
    children,
    variant,
    size,
    className,
}: Props) {
    return (
        <SmartLink
            href={href}
            className={cn(siteButton({ variant, size }), className)}
        >
            {children}
            {ARROW_VARIANTS.has(variant ?? 'solid') && (
                <span
                    aria-hidden="true"
                    className="text-base leading-none transition-transform duration-300 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                >
                    ↗
                </span>
            )}
        </SmartLink>
    );
}
