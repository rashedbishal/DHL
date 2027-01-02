import { Head, Link, setLayoutProps, useForm } from '@inertiajs/react';
import { ExternalLink, Loader2, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminPage, selectClass } from '@/components/admin/admin-page';
import { ConfirmDelete } from '@/components/admin/confirm-delete';
import { Field, FormSection } from '@/components/admin/field';
import { ImageInput } from '@/components/admin/image-input';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { IMAGE_SPECS } from '@/lib/image-specs';
import dataGaps from '@/routes/admin/data-gaps';
import projects from '@/routes/admin/projects';
import images from '@/routes/admin/projects/images';
import plans from '@/routes/admin/projects/plans';

type Option = { value: number; label: string };

type TextKey =
    | 'name'
    | 'project_id'
    | 'project_type_id'
    | 'location_id'
    | 'address'
    | 'google_map_url'
    | 'price'
    | 'size'
    | 'floors'
    | 'construction_start_date'
    | 'handover_date'
    | 'description'
    | 'surroundings'
    | 'apartment_size'
    | 'bedroom'
    | 'bathroom'
    | 'balcony'
    | 'kitchen'
    | 'living_dining'
    | 'parking'
    | 'garage_no'
    | 'garage_size'
    | 'apartment_direction'
    | 'youtube_video_id';

type Values = Record<TextKey, string> & {
    isFeatured: boolean;
    facilities: number[];
    tags: number[];
};

type Project = {
    id: number;
    name: string;
    url: string;
    thumbnail_url: string | null;
    images: { id: number; url: string }[];
    plans: { id: number; title: string; url: string; areas: number }[];
    gaps: { id: number; topic: string; needed: string }[];
};

type Props = {
    project: Project | null;
    values: Values;
    types: Option[];
    locations: Option[];
    facilities: Option[];
    tags: Option[];
    directions: string[];
    limits: Record<string, number>;
    uploadLimits: { thumbnail: number; gallery: number };
};

/** Floors are stored as "G+12"; the form edits just the number. */
const floorNumber = (floors: string) => floors.replace(/^G\+/i, '');

const clampFloors = (value: string) =>
    value === '' ? '' : String(Math.min(Math.max(Number(value) || 0, 0), 99));

function CheckList({
    name,
    options,
    selected,
    onChange,
    error,
}: {
    name: string;
    options: Option[];
    selected: number[];
    onChange: (selected: number[]) => void;
    error?: string;
}) {
    return (
        <div className="grid gap-2 sm:grid-cols-2 md:col-span-2 lg:grid-cols-3">
            {options.length === 0 && (
                <p className="text-sm text-muted-foreground">No options yet.</p>
            )}
            {options.map((option) => (
                <label
                    key={option.value}
                    htmlFor={`${name}-${option.value}`}
                    className="flex items-center gap-2 text-sm"
                >
                    <Checkbox
                        id={`${name}-${option.value}`}
                        checked={selected.includes(option.value)}
                        onCheckedChange={(checked) =>
                            onChange(
                                checked === true
                                    ? [...selected, option.value]
                                    : selected.filter(
                                          (v) => v !== option.value,
                                      ),
                            )
                        }
                    />
                    {option.label}
                </label>
            ))}
            <InputError message={error} />
        </div>
    );
}

function ProjectForm({
    project,
    values,
    types,
    locations,
    facilities,
    tags,
    directions,
    limits,
    uploadLimits,
    onSaved,
}: Props & { onSaved: () => void }) {
    const form = useForm({
        ...values,
        floors: floorNumber(values.floors),
        thumbnail: null as File | null,
        project_images: [] as File[],
    });
    const { data, setData } = form;
    const errors = form.errors as Record<string, string>;
    const errorCount = Object.keys(errors).length;

    function submit(event: FormEvent) {
        event.preventDefault();

        form.transform((current) => ({
            ...current,
            floors: current.floors ? `G+${current.floors}` : '',
            ...(project ? { _method: 'put' } : {}),
        }));

        form.post(
            project ? projects.update(project.id).url : projects.store().url,
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: (page) => {
                    // A failed save comes back with an error toast; keep the edits then.
                    const toast = page.flash?.toast as
                        | { type: string }
                        | undefined;

                    if (toast?.type !== 'error') {
                        onSaved();
                    }
                },
            },
        );
    }

    const text = (
        key: TextKey,
        label: string,
        limit: string,
        extra: {
            required?: boolean;
            placeholder?: string;
            help?: string;
            className?: string;
        } = {},
    ) => {
        const { placeholder, ...field } = extra;

        return (
            <Field
                id={key}
                label={label}
                value={data[key]}
                max={limits[limit]}
                error={errors[key]}
                {...field}
            >
                <Input
                    id={key}
                    value={data[key]}
                    maxLength={limits[limit]}
                    placeholder={placeholder}
                    onChange={(event) => setData(key, event.target.value)}
                />
            </Field>
        );
    };

    const area = (key: TextKey, label: string, limit: string) => (
        <Field
            id={key}
            label={label}
            value={data[key]}
            max={limits[limit]}
            error={errors[key]}
            className="md:col-span-2"
        >
            <Textarea
                id={key}
                rows={4}
                value={data[key]}
                maxLength={limits[limit]}
                onChange={(event) => setData(key, event.target.value)}
            />
        </Field>
    );

    const select = (
        key: TextKey,
        label: string,
        options: { value: number | string; label: string }[],
        required = false,
    ) => (
        <Field id={key} label={label} required={required} error={errors[key]}>
            <select
                id={key}
                value={data[key]}
                onChange={(event) => setData(key, event.target.value)}
                className={selectClass}
            >
                <option value="">{required ? 'Select…' : '— None —'}</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </Field>
    );

    return (
        <form
            onSubmit={submit}
            className="grid gap-6 xl:grid-cols-[1fr_20rem]"
            noValidate
        >
            <div className="grid min-w-0 content-start gap-6">
                {errorCount > 0 && (
                    <div
                        role="alert"
                        className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive-foreground"
                    >
                        Please fix{' '}
                        {errorCount === 1
                            ? 'the highlighted field'
                            : `${errorCount} highlighted fields`}{' '}
                        and save again.
                    </div>
                )}

                <FormSection title="Basic information">
                    {text('name', 'Project name', 'property.name', {
                        required: true,
                    })}
                    {text('project_id', 'Project ID', 'property.project_id', {
                        required: true,
                        placeholder: 'e.g. DHL-001',
                    })}
                    {select('project_type_id', 'Project type', types, true)}
                    {select('location_id', 'Location', locations, true)}
                    {text('address', 'Address', 'property.address', {
                        className: 'md:col-span-2',
                    })}
                    <Field
                        id="price"
                        label="Price (BDT)"
                        help="Visitors see this. Leave it empty to hide the price."
                        error={errors.price}
                    >
                        <Input
                            id="price"
                            type="number"
                            min={0}
                            step={1}
                            value={data.price}
                            onChange={(event) =>
                                setData('price', event.target.value)
                            }
                        />
                    </Field>
                    {text('size', 'Size', 'property.detail', {
                        placeholder: 'e.g. 5 Katha or 12,000 sq ft',
                    })}
                    <Field id="floors" label="Floors" error={errors.floors}>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">
                                G+
                            </span>
                            <Input
                                id="floors"
                                type="number"
                                min={0}
                                max={99}
                                value={data.floors}
                                onChange={(event) =>
                                    setData(
                                        'floors',
                                        clampFloors(event.target.value),
                                    )
                                }
                            />
                        </div>
                    </Field>
                    {text(
                        'construction_start_date',
                        'Construction start date',
                        'property.date',
                        { placeholder: 'e.g. 2027, Mar 2027 or 06 Mar 2027' },
                    )}
                    {text('handover_date', 'Handover date', 'property.date', {
                        placeholder: 'e.g. 2027, Mar 2027 or 06 Mar 2027',
                    })}
                    <label
                        htmlFor="isFeatured"
                        className="flex items-center gap-2 text-sm md:col-span-2"
                    >
                        <Checkbox
                            id="isFeatured"
                            checked={data.isFeatured}
                            onCheckedChange={(checked) =>
                                setData('isFeatured', checked === true)
                            }
                        />
                        Mark as featured (shown on the home page)
                    </label>
                </FormSection>

                <FormSection title="Description and location">
                    {area('description', 'Description', 'property.description')}
                    {area(
                        'surroundings',
                        'Surroundings',
                        'property.surroundings',
                    )}
                    {text(
                        'google_map_url',
                        'Google Map link',
                        'property.google_map_url',
                        {
                            className: 'md:col-span-2',
                            help: 'Paste a Google Maps place, share or embed link.',
                        },
                    )}
                    <Field
                        id="youtube_video_id"
                        label="YouTube video ID"
                        help="The 11-character ID, or a full YouTube link."
                        error={errors.youtube_video_id}
                        className="md:col-span-2"
                    >
                        <Input
                            id="youtube_video_id"
                            value={data.youtube_video_id}
                            onChange={(event) =>
                                setData('youtube_video_id', event.target.value)
                            }
                        />
                    </Field>
                </FormSection>

                <FormSection title="Unit details">
                    {text(
                        'apartment_size',
                        'Apartment size',
                        'property.apartment_size',
                        { className: 'md:col-span-2' },
                    )}
                    {text('bedroom', 'Bedroom', 'property.detail')}
                    {text('bathroom', 'Bathroom', 'property.detail')}
                    {text('balcony', 'Balcony', 'property.detail')}
                    {text('kitchen', 'Kitchen', 'property.detail')}
                    {text(
                        'living_dining',
                        'Living / dining',
                        'property.detail',
                    )}
                    {text('parking', 'Parking', 'property.detail')}
                    {text('garage_no', 'Garage number', 'property.detail')}
                    {text('garage_size', 'Garage size', 'property.detail')}
                    {select(
                        'apartment_direction',
                        'Apartment direction',
                        directions.map((d) => ({ value: d, label: d })),
                    )}
                </FormSection>

                <FormSection title="Facilities">
                    <CheckList
                        name="facility"
                        options={facilities}
                        selected={data.facilities}
                        onChange={(value) => setData('facilities', value)}
                        error={errors.facilities}
                    />
                </FormSection>

                <FormSection title="Tags">
                    <CheckList
                        name="tag"
                        options={tags}
                        selected={data.tags}
                        onChange={(value) => setData('tags', value)}
                        error={errors.tags}
                    />
                </FormSection>

                <FormSection title="Photos">
                    {project?.thumbnail_url && (
                        <div className="grid gap-2 md:col-span-2">
                            <p className="text-sm font-medium">
                                Current thumbnail
                            </p>
                            <img
                                src={project.thumbnail_url}
                                alt=""
                                className="h-32 w-24 rounded-md border object-cover"
                            />
                        </div>
                    )}
                    <ImageInput
                        id="thumbnail"
                        label={
                            project?.thumbnail_url
                                ? 'Replace thumbnail'
                                : 'Thumbnail'
                        }
                        spec={IMAGE_SPECS.projectThumbnail}
                        maxKb={uploadLimits.thumbnail}
                        files={data.thumbnail ? [data.thumbnail] : []}
                        onChange={(files) =>
                            setData('thumbnail', files[0] ?? null)
                        }
                        error={errors.thumbnail}
                    />
                    {project && project.images.length > 0 && (
                        <div className="grid gap-2 md:col-span-2">
                            <p className="text-sm font-medium">
                                Gallery ({project.images.length})
                            </p>
                            <ul className="flex flex-wrap gap-3">
                                {project.images.map((image) => (
                                    <li
                                        key={image.id}
                                        className="relative size-28 overflow-hidden rounded-md border"
                                    >
                                        <img
                                            src={image.url}
                                            alt=""
                                            className="h-full w-full object-cover"
                                        />
                                        <span className="absolute top-1 right-1 rounded-md bg-background/90">
                                            <ConfirmDelete
                                                url={
                                                    images.destroy({
                                                        id: project.id,
                                                        image: image.id,
                                                    }).url
                                                }
                                                title="Delete this image?"
                                            />
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                    <ImageInput
                        id="project_images"
                        label="Add gallery images"
                        spec={IMAGE_SPECS.projectGallery}
                        maxKb={uploadLimits.gallery}
                        multiple
                        files={data.project_images}
                        onChange={(files) => setData('project_images', files)}
                        error={
                            errors.project_images ??
                            Object.entries(errors).find(([key]) =>
                                key.startsWith('project_images.'),
                            )?.[1]
                        }
                    />
                </FormSection>

                <FormSection
                    title="Floor plans"
                    description="Save your changes above before opening a plan."
                >
                    {project ? (
                        <div className="grid gap-4 md:col-span-2">
                            {project.plans.length > 0 && (
                                <ul className="grid gap-3 sm:grid-cols-2">
                                    {project.plans.map((plan) => (
                                        <li key={plan.id}>
                                            <Link
                                                href={plans.edit({
                                                    project: project.id,
                                                    plan: plan.id,
                                                })}
                                                className="flex items-center gap-3 rounded-md border p-2 hover:bg-muted/50"
                                            >
                                                <img
                                                    src={plan.url}
                                                    alt=""
                                                    className="size-16 rounded bg-white object-contain"
                                                />
                                                <span className="grid text-sm">
                                                    <span className="font-medium">
                                                        {plan.title}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {plan.areas === 0
                                                            ? 'No clickable areas yet'
                                                            : `${plan.areas} clickable areas`}
                                                    </span>
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <div>
                                <Button asChild variant="outline" size="sm">
                                    <Link href={plans.create(project.id)}>
                                        <Plus /> Add floor plan
                                    </Link>
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground md:col-span-2">
                            Create the project first, then add its floor plans
                            here.
                        </p>
                    )}
                </FormSection>
            </div>

            <aside className="order-first xl:order-last">
                <div className="sticky top-4 grid gap-3 rounded-xl border bg-card p-5">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && (
                            <Loader2 className="animate-spin" />
                        )}
                        {project ? 'Save changes' : 'Create project'}
                    </Button>
                    {project && (
                        <Button asChild variant="outline">
                            <a
                                href={project.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <ExternalLink /> View on website
                            </a>
                        </Button>
                    )}
                    <Button asChild variant="ghost">
                        <Link href={projects.index()}>Back to projects</Link>
                    </Button>
                    {project && (
                        <ConfirmDelete
                            url={projects.destroy(project.id).url}
                            title={`Delete “${project.name}”?`}
                            description="The project and its photos are removed. This cannot be undone."
                            trigger={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    className="text-destructive-foreground hover:text-destructive-foreground"
                                >
                                    Delete project
                                </Button>
                            }
                        />
                    )}
                </div>
                {project && project.gaps.length > 0 && (
                    <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm">
                        <h2 className="font-semibold">
                            To confirm ({project.gaps.length})
                        </h2>
                        <ul className="mt-3 grid gap-3">
                            {project.gaps.map((gap) => (
                                <li key={gap.id}>
                                    <Link
                                        href={dataGaps.edit(gap.id)}
                                        className="font-medium hover:underline"
                                    >
                                        {gap.topic}
                                    </Link>
                                    <p className="text-muted-foreground">
                                        {gap.needed}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </aside>
        </form>
    );
}

export default function ProjectFormPage(props: Props) {
    const { project } = props;
    const title = project ? project.name : 'New project';
    // Remounting after a save reloads the form with the values as stored.
    const [version, setVersion] = useState(0);

    setLayoutProps({
        breadcrumbs: [
            { title: 'Projects', href: projects.index().url },
            {
                title,
                href: project
                    ? projects.edit(project.id).url
                    : projects.create().url,
            },
        ],
    });

    return (
        <AdminPage title={title}>
            <Head title={title} />
            <ProjectForm
                key={`${project?.id ?? 'new'}-${version}`}
                {...props}
                onSaved={() => setVersion((v) => v + 1)}
            />
        </AdminPage>
    );
}
