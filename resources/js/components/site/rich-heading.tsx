import type { ElementType } from 'react';
import { Fragment } from 'react';
import { cn } from '@/lib/utils';

/**
 * Display heading where words wrapped in *asterisks* render as an accent italic,
 * e.g. "Homes built for *generations*".
 */
export function RichHeading({
    text,
    as: Tag = 'h2',
    className,
    id,
}: {
    text: string | null | undefined;
    as?: ElementType;
    className?: string;
    id?: string;
}) {
    if (!text) {
        return null;
    }

    const parts = text.split(/\*([^*]+)\*/g);

    return (
        <Tag
            id={id}
            className={cn(
                'font-display leading-[1.04] tracking-[-0.01em] text-balance',
                className,
            )}
        >
            {parts.map((part, index) =>
                index % 2 === 1 ? (
                    <em key={index} className="text-brass italic">
                        {part}
                    </em>
                ) : (
                    <Fragment key={index}>{part}</Fragment>
                ),
            )}
        </Tag>
    );
}

export function SectionIntro({
    eyebrow,
    heading,
    subheading,
    align = 'left',
    as = 'h2',
    tone = 'dark',
    className,
    children,
}: {
    eyebrow?: string | null;
    heading?: string | null;
    subheading?: string | null;
    align?: 'left' | 'center';
    as?: ElementType;
    tone?: 'dark' | 'light';
    className?: string;
    children?: React.ReactNode;
}) {
    if (!eyebrow && !heading && !subheading) {
        return null;
    }

    return (
        <div
            className={cn(
                'flex flex-col gap-4 md:flex-row md:items-end md:justify-between',
                align === 'center' &&
                    'items-center text-center md:flex-col md:items-center',
                className,
            )}
        >
            <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
                {eyebrow && <p className="mb-4 eyebrow">{eyebrow}</p>}
                <RichHeading
                    as={as}
                    text={heading}
                    className={cn(
                        'practice-section-title',
                        tone === 'light' ? 'text-ivory' : 'text-ink',
                    )}
                />
                {subheading && (
                    <p
                        className={cn(
                            'mt-5 text-base leading-relaxed md:text-lg',
                            tone === 'light' ? 'text-ivory/75' : 'text-stone',
                        )}
                    >
                        {subheading}
                    </p>
                )}
            </div>
            {children && (
                <div className="shrink-0 self-start md:self-auto">
                    {children}
                </div>
            )}
        </div>
    );
}
