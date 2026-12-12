import type { ReactNode } from 'react';
import { SmartLink } from '@/components/site/smart-link';

export function Label({
    number,
    children,
}: {
    number: string;
    children: string;
}) {
    return (
        <div className="practice-label">
            <span>{number}</span>
            <span>{children}</span>
        </div>
    );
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
            <span>↗</span>
        </SmartLink>
    );
}
