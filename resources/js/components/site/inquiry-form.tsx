import { useForm } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useId, useState } from 'react';
import { store } from '@/actions/App/Http/Controllers/Site/InquiryController';
import { cn } from '@/lib/utils';

type InquiryType = 'general' | 'property' | 'viewing';

type Props = {
    type?: InquiryType;
    propertyId?: number;
    projectId?: number;
    allowViewing?: boolean;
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
                    'eyebrow text-[0.65rem]',
                    tone === 'dark' ? 'text-paper/60' : 'text-stone',
                )}
            >
                {label}
            </label>
            {children}
            {error && (
                <p id={`${id}-error`} className="mt-1.5 text-sm text-[#b3261e]">
                    {error}
                </p>
            )}
        </div>
    );
}

export function InquiryForm({
    type = 'general',
    propertyId,
    projectId,
    allowViewing = false,
    tone = 'light',
    submitLabel = 'Send enquiry',
    compact = false,
    className,
}: Props) {
    const uid = useId();
    const [sent, setSent] = useState(false);
    const form = useForm({
        type: type as InquiryType,
        name: '',
        email: '',
        phone: '',
        message: '',
        preferred_date: '',
        preferred_time: '',
        property_id: propertyId ?? null,
        project_id: projectId ?? null,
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
        'h-12 w-full rounded-none border-0 border-b bg-transparent text-[0.95rem] transition-colors outline-none',
        tone === 'dark'
            ? 'border-paper/25 text-paper [color-scheme:dark] placeholder:text-paper/40 focus:border-paper'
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
                        tone === 'dark' ? 'text-paper' : 'text-ink',
                    )}
                >
                    Thank you.
                </p>
                <p className={tone === 'dark' ? 'text-paper/70' : 'text-stone'}>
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

    const isViewing = form.data.type === 'viewing';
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
            {allowViewing && (
                <fieldset className="sm:col-span-2">
                    <legend className="sr-only">Enquiry type</legend>
                    <div className="flex flex-wrap gap-2">
                        {(
                            [
                                ['property', 'Ask a question'],
                                ['viewing', 'Request a viewing'],
                            ] as const
                        ).map(([value, label]) => (
                            <label
                                key={value}
                                className={cn(
                                    'cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold tracking-[0.12em] uppercase transition-colors has-focus-visible:outline-2 has-focus-visible:outline-brass',
                                    form.data.type === value
                                        ? tone === 'dark'
                                            ? 'border-paper bg-paper text-ink'
                                            : 'border-ink bg-ink text-paper'
                                        : tone === 'dark'
                                          ? 'border-paper/30 text-paper/80'
                                          : 'border-line text-stone',
                                )}
                            >
                                <input
                                    type="radio"
                                    name="inquiry-type"
                                    value={value}
                                    checked={form.data.type === value}
                                    onChange={() => form.setData('type', value)}
                                    className="sr-only"
                                />
                                {label}
                            </label>
                        ))}
                    </div>
                </fieldset>
            )}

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
                    maxLength={120}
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
                    maxLength={255}
                    aria-invalid={Boolean(form.errors.email)}
                    aria-describedby={describe('email')}
                    className={inputClass}
                />
            </Field>
            <Field
                id={`${uid}-phone`}
                label="Phone (optional)"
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
                    maxLength={40}
                    aria-invalid={Boolean(form.errors.phone)}
                    aria-describedby={describe('phone')}
                    className={inputClass}
                />
            </Field>

            {isViewing ? (
                <div className="grid grid-cols-2 gap-4">
                    <Field
                        id={`${uid}-date`}
                        label="Preferred date"
                        error={form.errors.preferred_date}
                        tone={tone}
                    >
                        <input
                            id={`${uid}-date`}
                            type="date"
                            value={form.data.preferred_date}
                            onChange={(event) =>
                                form.setData(
                                    'preferred_date',
                                    event.target.value,
                                )
                            }
                            required
                            aria-invalid={Boolean(form.errors.preferred_date)}
                            aria-describedby={describe('preferred_date')}
                            className={inputClass}
                        />
                    </Field>
                    <Field
                        id={`${uid}-time`}
                        label="Time"
                        error={form.errors.preferred_time}
                        tone={tone}
                    >
                        <select
                            id={`${uid}-time`}
                            value={form.data.preferred_time}
                            onChange={(event) =>
                                form.setData(
                                    'preferred_time',
                                    event.target.value,
                                )
                            }
                            className={cn(
                                inputClass,
                                tone === 'dark' && '[&>option]:text-ink',
                            )}
                        >
                            <option value="">Any time</option>
                            <option value="morning">Morning</option>
                            <option value="afternoon">Afternoon</option>
                            <option value="evening">Evening</option>
                        </select>
                    </Field>
                </div>
            ) : (
                !compact && (
                    <div className="hidden sm:block" aria-hidden="true" />
                )
            )}

            <div className="sm:col-span-2">
                <Field
                    id={`${uid}-message`}
                    label={
                        type === 'general'
                            ? 'How can we help?'
                            : 'Message (optional)'
                    }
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
                        maxLength={3000}
                        aria-invalid={Boolean(form.errors.message)}
                        aria-describedby={describe('message')}
                        className={cn(inputClass, 'h-auto resize-y py-3')}
                    />
                </Field>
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

            {(form.errors.property_id || form.errors.type) && (
                <p className="text-sm text-[#b3261e] sm:col-span-2">
                    {form.errors.property_id || form.errors.type}
                </p>
            )}

            <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                <p
                    className={cn(
                        'text-xs',
                        tone === 'dark' ? 'text-paper/50' : 'text-stone',
                    )}
                >
                    We only use your details to respond to this enquiry.
                </p>
                <button
                    type="submit"
                    disabled={form.processing}
                    className={cn(
                        'inline-flex h-12 items-center justify-center rounded-full px-8 text-xs font-semibold tracking-[0.14em] uppercase transition-colors disabled:opacity-60',
                        tone === 'dark'
                            ? 'bg-paper text-ink hover:bg-sand'
                            : 'bg-ink text-paper hover:bg-[color-mix(in_oklab,var(--color-ink)_86%,white)]',
                    )}
                >
                    {form.processing ? 'Sending…' : submitLabel}
                </button>
            </div>
        </form>
    );
}
