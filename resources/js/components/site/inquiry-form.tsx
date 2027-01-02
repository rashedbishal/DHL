import { useForm } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useId, useState } from 'react';
import { store } from '@/routes/contact';
import { cn } from '@/lib/utils';

type Props = {
    tone?: 'light' | 'dark';
    submitLabel?: string;
    /** Single-column layout for narrow sidebars. */
    compact?: boolean;
    className?: string;
};

function Field({
    id,
    label,
    error,
    tone,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    tone: 'light' | 'dark';
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col">
            <label
                htmlFor={id}
                className={cn(
                    'text-sm',
                    tone === 'dark' ? 'text-ivory/70' : 'text-stone',
                )}
            >
                {label}
            </label>
            {children}
            {error && (
                <p id={`${id}-error`} className="mt-1.5 text-sm text-[#ff9b93]">
                    {error}
                </p>
            )}
        </div>
    );
}

export function InquiryForm({
    tone = 'light',
    submitLabel = 'Send enquiry',
    compact = false,
    className,
}: Props) {
    const uid = useId();
    const [sent, setSent] = useState(false);
    const form = useForm({
        name: '',
        email: '',
        phone: '',
        message: '',
        website: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.submit(store(), {
            preserveScroll: true,
            onSuccess: () => {
                setSent(true);
                form.reset();
            },
        });
    }

    const inputClass = cn(
        'h-12 w-full rounded-none border-0 border-b bg-transparent text-base transition-colors outline-none',
        tone === 'dark'
            ? 'border-ivory/25 text-ivory [color-scheme:dark] placeholder:text-ivory/40 focus:border-ivory'
            : 'border-line text-ink placeholder:text-stone/60 focus:border-ink',
    );

    if (sent) {
        return (
            <div
                role="status"
                className={cn(
                    'flex flex-col items-start gap-4 py-6',
                    className,
                )}
            >
                <CheckCircle2
                    className="size-8 text-brass"
                    aria-hidden="true"
                    strokeWidth={1.4}
                />
                <p
                    className={cn(
                        'font-display text-3xl',
                        tone === 'dark' ? 'text-ivory' : 'text-ink',
                    )}
                >
                    Thank you.
                </p>
                <p className={tone === 'dark' ? 'text-ivory/70' : 'text-stone'}>
                    Your message has been received. We will be in touch shortly.
                </p>
                <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="text-sm underline underline-offset-4"
                >
                    Send another message
                </button>
            </div>
        );
    }

    const describe = (field: keyof typeof form.errors) =>
        form.errors[field] ? `${uid}-${field}-error` : undefined;

    return (
        <form
            onSubmit={submit}
            noValidate
            className={cn(
                'relative grid gap-6',
                !compact && 'sm:grid-cols-2',
                className,
            )}
        >
            <Field
                id={`${uid}-name`}
                label="Full name"
                error={form.errors.name}
                tone={tone}
            >
                <input
                    id={`${uid}-name`}
                    value={form.data.name}
                    onChange={(event) =>
                        form.setData('name', event.target.value)
                    }
                    autoComplete="name"
                    required
                    maxLength={100}
                    aria-invalid={Boolean(form.errors.name)}
                    aria-describedby={describe('name')}
                    className={inputClass}
                />
            </Field>
            <Field
                id={`${uid}-email`}
                label="Email"
                error={form.errors.email}
                tone={tone}
            >
                <input
                    id={`${uid}-email`}
                    type="email"
                    value={form.data.email}
                    onChange={(event) =>
                        form.setData('email', event.target.value)
                    }
                    autoComplete="email"
                    required
                    maxLength={254}
                    aria-invalid={Boolean(form.errors.email)}
                    aria-describedby={describe('email')}
                    className={inputClass}
                />
            </Field>
            <Field
                id={`${uid}-phone`}
                label="Phone"
                error={form.errors.phone}
                tone={tone}
            >
                <input
                    id={`${uid}-phone`}
                    type="tel"
                    value={form.data.phone}
                    onChange={(event) =>
                        form.setData('phone', event.target.value)
                    }
                    autoComplete="tel"
                    required
                    maxLength={20}
                    aria-invalid={Boolean(form.errors.phone)}
                    aria-describedby={describe('phone')}
                    className={inputClass}
                />
            </Field>

            <div className="sm:col-span-2">
                <Field
                    id={`${uid}-message`}
                    label="How can we help?"
                    error={form.errors.message}
                    tone={tone}
                >
                    <textarea
                        id={`${uid}-message`}
                        value={form.data.message}
                        onChange={(event) =>
                            form.setData('message', event.target.value)
                        }
                        rows={4}
                        required
                        maxLength={255}
                        aria-invalid={Boolean(form.errors.message)}
                        aria-describedby={describe('message')}
                        className={cn(inputClass, 'h-auto resize-y py-3')}
                    />
                </Field>
                <p
                    className={cn(
                        'mt-1 text-right text-xs tabular-nums',
                        tone === 'dark' ? 'text-ivory/50' : 'text-stone',
                    )}
                >
                    {form.data.message.length}/255
                </p>
            </div>

            {/* Honeypot: hidden from people and assistive technology. */}
            <div
                className="absolute -left-[9999px] h-px w-px overflow-hidden"
                aria-hidden="true"
            >
                <label htmlFor={`${uid}-website`}>Website</label>
                <input
                    id={`${uid}-website`}
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.data.website}
                    onChange={(event) =>
                        form.setData('website', event.target.value)
                    }
                />
            </div>

            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                <p
                    className={cn(
                        'text-xs',
                        tone === 'dark' ? 'text-ivory/50' : 'text-stone',
                    )}
                >
                    We only use your details to respond to this enquiry.
                </p>
                <button
                    type="submit"
                    disabled={form.processing}
                    className={cn(
                        'inline-flex h-12 items-center justify-center rounded-full px-8 text-[0.8rem] font-medium tracking-[0.03em] whitespace-nowrap uppercase transition-colors disabled:opacity-60',
                        tone === 'dark'
                            ? 'bg-ivory text-night hover:bg-ivory/85'
                            : 'bg-ink text-paper hover:bg-[color-mix(in_oklab,var(--color-ink)_86%,white)]',
                    )}
                >
                    {form.processing ? 'Sending…' : submitLabel}
                </button>
            </div>
        </form>
    );
}
