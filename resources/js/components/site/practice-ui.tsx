import type { ReactNode } from 'react';
import { SmartLink } from '@/components/site/smart-link';

/** The thin titled line that opens a section. */
export function Label({
    children,
    className = '',
}: {
    children: string;
    className?: string;
}) {
    return <p className={`practice-label ${className}`}>{children}</p>;
}

export function Display({
    children,
    className = '',
}: {
    children: ReactNode;
    className?: string;
}) {
    return <h2 className={`practice-display ${className}`}>{children}</h2>;
}

export function Pill({
    href,
    children,
}: {
    href: string;
    children: ReactNode;
}) {
    return (
        <SmartLink href={href} className="practice-pill">
            {children}
            <span aria-hidden="true">↗</span>
        </SmartLink>
    );
}
