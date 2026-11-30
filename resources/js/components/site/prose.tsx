import { cn } from '@/lib/utils';

/**
 * Renders HTML produced server-side from Markdown with raw HTML stripped and
 * unsafe links removed (App\Support\Markdown). Never pass unsanitized input.
 */
export function Prose({
    html,
    className,
}: {
    html: string | null | undefined;
    className?: string;
}) {
    if (!html) {
        return null;
    }

    return (
        <div
            className={cn('prose-site', className)}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}
