import { Link } from '@inertiajs/react';
import type { AriaAttributes, ReactNode } from 'react';

type Props = Pick<
    AriaAttributes,
    'aria-label' | 'aria-current' | 'aria-haspopup'
> & {
    className?: string;
    href: string;
    newTab?: boolean;
    children: ReactNode;
    prefetch?: boolean;
};

/**
 * Inertia link for internal pages, plain anchor for external URLs, files,
 * mailto/tel links and anything opened in a new tab.
 */
export function SmartLink({
    href,
    newTab = false,
    children,
    prefetch = true,
    ...props
}: Props) {
    const isInternal =
        href.startsWith('/') &&
        !href.startsWith('//') &&
        !href.startsWith('/storage/') &&
        !newTab;

    if (isInternal) {
        return (
            <Link href={href} prefetch={prefetch} {...props}>
                {children}
            </Link>
        );
    }

    const isExternal = /^https?:\/\//.test(href);

    return (
        <a
            href={href}
            target={newTab || isExternal ? '_blank' : undefined}
            rel={newTab || isExternal ? 'noopener noreferrer' : undefined}
            {...props}
        >
            {children}
        </a>
    );
}
