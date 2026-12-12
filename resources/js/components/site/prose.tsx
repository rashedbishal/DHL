import { cn } from '@/lib/utils';

/**
 * Renders HTML that was sanitised server-side (App\Services\RichTextSanitizer).
 * Never pass unsanitised input.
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
