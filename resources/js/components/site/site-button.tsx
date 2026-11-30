import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SmartLink } from './smart-link';

export const siteButton = cva(
    'group/btn inline-flex items-center justify-center gap-2.5 rounded-full text-[0.8rem] font-medium tracking-[0.08em] uppercase transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brass disabled:pointer-events-none disabled:opacity-60',
    {
        variants: {
            variant: {
                solid: 'bg-ink text-paper hover:bg-[color-mix(in_oklab,var(--color-ink)_86%,white)]',
                accent: 'bg-brass text-paper hover:bg-[color-mix(in_oklab,var(--color-brass)_85%,black)]',
                light: 'bg-paper text-ink hover:bg-sand',
                outline:
                    'border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-paper',
                'outline-light':
                    'border border-paper/40 text-paper hover:border-paper hover:bg-paper hover:text-ink',
                link: 'h-auto rounded-none px-0 text-ink underline decoration-brass/60 underline-offset-[6px] hover:decoration-brass',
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
        </SmartLink>
    );
}
