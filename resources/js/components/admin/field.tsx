import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/** A labelled form control with an optional "(x/y)" counter, hint and error. */
export function Field({
    id,
    label,
    required,
    value,
    max,
    help,
    error,
    className,
    children,
}: {
    id: string;
    label: string;
    required?: boolean;
    value?: string;
    max?: number;
    help?: string;
    error?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid content-start gap-2', className)}>
            <div className="flex items-baseline justify-between gap-3">
                <Label htmlFor={id}>
                    {label}
                    {required && (
                        <span className="text-destructive-foreground"> *</span>
                    )}
                </Label>
                {max !== undefined && value !== undefined && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {value.length}/{max}
                    </span>
                )}
            </div>
            {children}
            {help && <p className="text-xs text-muted-foreground">{help}</p>}
            <InputError message={error} />
        </div>
    );
}

export function FormSection({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <section className="rounded-xl border bg-card p-5 md:p-6">
            <h2 className="text-base font-semibold">{title}</h2>
            {description && (
                <p className="mt-1 text-sm text-muted-foreground">
                    {description}
                </p>
            )}
            <div className="mt-5 grid gap-5 md:grid-cols-2">{children}</div>
        </section>
    );
}
