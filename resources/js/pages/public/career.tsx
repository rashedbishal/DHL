import { useForm, usePage } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useRef, useState } from 'react';
import { PageHeader } from '@/components/site/page-header';
import { Prose } from '@/components/site/prose';
import { ResponsiveImage } from '@/components/site/responsive-image';
import type { MediaItem, SeoData } from '@/types';

type Job = {
    id: number;
    title: string;
    department: string | null;
    location: string | null;
    job_type: string | null;
    vacancies: number | null;
    experience: string | null;
    salary: string | null;
    deadline: string | null;
    description: string;
};

type Props = {
    settings: {
        heading: string | null;
        subtitle: string | null;
        no_openings_message: string | null;
        hero: MediaItem | null;
    };
    jobs: Job[];
    limits: {
        name: number;
        email: number;
        position: number;
        message: number;
        cv_kb: number;
    };
};

const OTHER = 'other';

const inputClass =
    'h-12 w-full rounded-none border-0 border-b border-line bg-transparent text-[0.95rem] text-ink outline-none focus:border-ink';

function Field({
    id,
    label,
    error,
    count,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    count?: string;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col">
            <label htmlFor={id} className="eyebrow text-[0.65rem] text-stone">
                {label}
            </label>
            {children}
            <div className="flex justify-between gap-4 text-xs">
                <p
                    role={error ? 'alert' : undefined}
                    className="text-[#b3261e]"
                >
                    {error}
                </p>
                {count && <p className="text-stone tabular-nums">{count}</p>}
            </div>
        </div>
    );
}

export default function Career({ settings, jobs, limits }: Props) {
    const { seo } = usePage<{ seo: SeoData }>().props;
    const [sent, setSent] = useState(false);
    const formRef = useRef<HTMLDivElement>(null);
    const form = useForm({
        job_post_id: '',
        custom_position: '',
        name: '',
        phone: '',
        email: '',
        message: '',
        cv: null as File | null,
    });
    const { data, setData } = form;
    const errors = form.errors as Record<string, string>;
    const needsPosition = jobs.length === 0 || data.job_post_id === OTHER;

    function applyFor(job: Job) {
        setData('job_post_id', String(job.id));
        setSent(false);
        formRef.current?.scrollIntoView({ behavior: 'smooth' });
    }

    function pickCv(input: HTMLInputElement) {
        const file = input.files?.[0] ?? null;
        const problem =
            file && !/\.(pdf|docx)$/i.test(file.name)
                ? 'Your CV must be a PDF or DOCX file.'
                : file && file.size > limits.cv_kb * 1024
                  ? 'Your CV must not be larger than 5 MB.'
                  : null;

        if (problem) {
            input.value = '';
            form.setError('cv', problem);
            setData('cv', null);

            return;
        }

        form.clearErrors('cv');
        setData('cv', file);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.transform((current) => ({
            ...current,
            job_post_id:
                current.job_post_id === OTHER ? '' : current.job_post_id,
        }));
        form.post('/career', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSent(true);
                form.reset();
            },
        });
    }

    return (
        <>
            <PageHeader
                title={settings.heading ?? 'Careers'}
                intro={settings.subtitle}
                breadcrumbs={seo.breadcrumbs}
            />
            {settings.hero && (
                <ResponsiveImage
                    media={settings.hero}
                    alt=""
                    className="aspect-[16/6] w-full"
                />
            )}
            <section className="container-site py-16">
                <h2 className="font-display text-4xl text-ink">
                    Open positions
                </h2>
                {jobs.length === 0 ? (
                    <p className="mt-5 max-w-2xl text-stone">
                        {settings.no_openings_message}
                    </p>
                ) : (
                    <ul className="mt-8 divide-y divide-line border-y border-line">
                        {jobs.map((job) => (
                            <li key={job.id} className="py-6">
                                <h3 className="font-display text-2xl text-ink">
                                    {job.title}
                                </h3>
                                <p className="mt-1 text-sm text-stone">
                                    {[
                                        job.department,
                                        job.location,
                                        job.job_type,
                                        job.vacancies &&
                                            `${job.vacancies} ${job.vacancies === 1 ? 'vacancy' : 'vacancies'}`,
                                        job.experience &&
                                            `Experience: ${job.experience}`,
                                        job.salary && `Salary: ${job.salary}`,
                                        job.deadline &&
                                            `Apply by ${job.deadline}`,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                                <details className="mt-3">
                                    <summary className="cursor-pointer text-sm underline underline-offset-4">
                                        Job description
                                    </summary>
                                    <Prose
                                        html={job.description}
                                        className="mt-4 max-w-3xl"
                                    />
                                </details>
                                <button
                                    type="button"
                                    onClick={() => applyFor(job)}
                                    className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-6 text-xs font-semibold tracking-[0.14em] text-paper uppercase"
                                >
                                    Apply
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            <section className="bg-sand py-16" ref={formRef}>
                <div className="container-site max-w-3xl rounded-md bg-paper p-8 ring-1 ring-line md:p-12">
                    <h2 className="mb-8 font-display text-4xl text-ink">
                        Apply
                    </h2>
                    {sent ? (
                        <div role="status">
                            <CheckCircle2
                                className="size-8 text-brass"
                                aria-hidden="true"
                            />
                            <p className="mt-4 font-display text-2xl text-ink">
                                Your application has been received.
                            </p>
                            <button
                                type="button"
                                onClick={() => setSent(false)}
                                className="mt-4 text-sm underline underline-offset-4"
                            >
                                Send another application
                            </button>
                        </div>
                    ) : (
                        <form
                            onSubmit={submit}
                            noValidate
                            className="grid gap-6 sm:grid-cols-2"
                        >
                            {jobs.length > 0 && (
                                <Field
                                    id="job_post_id"
                                    label="Position"
                                    error={errors.job_post_id}
                                >
                                    <select
                                        id="job_post_id"
                                        value={data.job_post_id}
                                        onChange={(event) =>
                                            setData(
                                                'job_post_id',
                                                event.target.value,
                                            )
                                        }
                                        className={inputClass}
                                    >
                                        <option value="">
                                            Select a position
                                        </option>
                                        {jobs.map((job) => (
                                            <option key={job.id} value={job.id}>
                                                {job.title}
                                            </option>
                                        ))}
                                        <option value={OTHER}>Other</option>
                                    </select>
                                </Field>
                            )}
                            {needsPosition && (
                                <Field
                                    id="custom_position"
                                    label="Position you are applying for"
                                    error={errors.custom_position}
                                >
                                    <input
                                        id="custom_position"
                                        value={data.custom_position}
                                        maxLength={limits.position}
                                        onChange={(event) =>
                                            setData(
                                                'custom_position',
                                                event.target.value,
                                            )
                                        }
                                        className={inputClass}
                                    />
                                </Field>
                            )}
                            <Field
                                id="name"
                                label="Full name"
                                error={errors.name}
                            >
                                <input
                                    id="name"
                                    autoComplete="name"
                                    value={data.name}
                                    maxLength={limits.name}
                                    onChange={(event) =>
                                        setData('name', event.target.value)
                                    }
                                    className={inputClass}
                                />
                            </Field>
                            <Field
                                id="phone"
                                label="Mobile number"
                                error={errors.phone}
                            >
                                <input
                                    id="phone"
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="017XXXXXXXX"
                                    value={data.phone}
                                    maxLength={11}
                                    onChange={(event) =>
                                        setData('phone', event.target.value)
                                    }
                                    className={inputClass}
                                />
                            </Field>
                            <Field
                                id="email"
                                label="Email (optional)"
                                error={errors.email}
                            >
                                <input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    value={data.email}
                                    maxLength={limits.email}
                                    onChange={(event) =>
                                        setData('email', event.target.value)
                                    }
                                    className={inputClass}
                                />
                            </Field>
                            <div className="sm:col-span-2">
                                <Field
                                    id="message"
                                    label="Cover letter"
                                    error={errors.message}
                                    count={`${data.message.length}/${limits.message}`}
                                >
                                    <textarea
                                        id="message"
                                        rows={6}
                                        value={data.message}
                                        maxLength={limits.message}
                                        onChange={(event) =>
                                            setData(
                                                'message',
                                                event.target.value,
                                            )
                                        }
                                        className={`${inputClass} h-auto py-3`}
                                    />
                                </Field>
                            </div>
                            <div className="sm:col-span-2">
                                <Field
                                    id="cv"
                                    label="CV (PDF or DOCX, up to 5 MB)"
                                    error={errors.cv}
                                >
                                    <input
                                        id="cv"
                                        type="file"
                                        accept=".pdf,.docx"
                                        onChange={(event) =>
                                            pickCv(event.target)
                                        }
                                        className="py-3 text-sm"
                                    />
                                </Field>
                            </div>
                            {errors.form && (
                                <p
                                    role="alert"
                                    className="text-sm text-[#b3261e] sm:col-span-2"
                                >
                                    {errors.form}
                                </p>
                            )}
                            <button
                                type="submit"
                                disabled={form.processing}
                                className="inline-flex h-12 items-center justify-center rounded-full bg-ink px-8 text-xs font-semibold tracking-[0.14em] text-paper uppercase disabled:opacity-60 sm:col-span-2 sm:w-fit"
                            >
                                {form.processing
                                    ? 'Sending…'
                                    : 'Submit application'}
                            </button>
                        </form>
                    )}
                </div>
            </section>
        </>
    );
}
