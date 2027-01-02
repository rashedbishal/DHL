import { Head, Link, setLayoutProps, useForm } from '@inertiajs/react';
import { ExternalLink, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminPage } from '@/components/admin/admin-page';
import { AreaEditor } from '@/components/admin/area-editor';
import { ConfirmDelete } from '@/components/admin/confirm-delete';
import { Field, FormSection } from '@/components/admin/field';
import { ImageInput } from '@/components/admin/image-input';
import type { PlanArea } from '@/components/site/sections/floor-plans';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { IMAGE_SPECS } from '@/lib/image-specs';
import projects from '@/routes/admin/projects';
import plans from '@/routes/admin/projects/plans';

type TextKey =
    | 'title'
    | 'unit_type'
    | 'floor_range'
    | 'size'
    | 'bedroom'
    | 'bathroom'
    | 'sort_order';

type Props = {
    project: { id: number; name: string; url: string };
    plan: {
        id: number;
        title: string;
        image_url: string;
        width: number;
        height: number;
        pdf_url: string | null;
    } | null;
    values: Record<TextKey, string>;
    areas: PlanArea[];
    otherPlans: { value: number; label: string }[];
    limits: Record<string, number>;
    uploadLimits: { image: number; pdf: number };
};

function PlanForm({
    project,
    plan,
    values,
    areas,
    otherPlans,
    limits,
    uploadLimits,
    onSaved,
}: Props & { onSaved: () => void }) {
    const form = useForm({
        ...values,
        areas,
        image: null as File | null,
        pdf: null as File | null,
        remove_pdf: false,
    });
    const { data, setData } = form;
    const [drawing, setDrawing] = useState(false);
    const errors = form.errors as Record<string, string>;

    function submit(event: FormEvent) {
        event.preventDefault();

        form.transform((current) => ({
            ...current,
            areas: JSON.stringify(current.areas),
            ...(plan ? { _method: 'put' } : {}),
        }));

        form.post(
            plan
                ? plans.update({ project: project.id, plan: plan.id }).url
                : plans.store(project.id).url,
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: (page) => {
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
        placeholder: string,
        required = false,
    ) => (
        <Field
            id={key}
            label={label}
            required={required}
            value={data[key]}
            max={limits[limit]}
            error={errors[key]}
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

    return (
        <form onSubmit={submit} className="grid gap-6" noValidate>
            {Object.keys(errors).length > 0 && (
                <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive-foreground"
                >
                    Please fix the highlighted fields and save again.
                </div>
            )}

            <FormSection title="Plan details">
                {text(
                    'title',
                    'Title',
                    'plan.title',
                    'e.g. Type A, or Typical floor',
                    true,
                )}
                {text('unit_type', 'Unit type', 'plan.unit_type', 'e.g. A')}
                {text(
                    'floor_range',
                    'Floors',
                    'plan.floor_range',
                    'e.g. 1st to 9th floor',
                )}
                {text('size', 'Size', 'plan.size', 'e.g. 1,395 sft')}
                {text('bedroom', 'Bedrooms', 'plan.rooms', 'e.g. 3')}
                {text('bathroom', 'Bathrooms', 'plan.rooms', 'e.g. 3')}
                <Field
                    id="sort_order"
                    label="Position"
                    help="Plans show from the lowest number to the highest."
                    error={errors.sort_order}
                >
                    <Input
                        id="sort_order"
                        type="number"
                        min={0}
                        max={999}
                        value={data.sort_order}
                        onChange={(event) =>
                            setData('sort_order', event.target.value)
                        }
                    />
                </Field>
            </FormSection>

            <FormSection
                title="Files"
                description={
                    plan
                        ? 'If a new image has different margins, check the clickable areas after saving.'
                        : undefined
                }
            >
                <ImageInput
                    id="image"
                    label={plan ? 'Replace plan image' : 'Plan image *'}
                    spec={IMAGE_SPECS.floorPlan}
                    maxKb={uploadLimits.image}
                    files={data.image ? [data.image] : []}
                    onChange={(files) => setData('image', files[0] ?? null)}
                    error={errors.image}
                />
                <Field
                    id="pdf"
                    label="PDF for visitors to download (optional)"
                    help={`Max ${uploadLimits.pdf / 1024} MB`}
                    error={errors.pdf}
                    className="md:col-span-2"
                >
                    <Input
                        id="pdf"
                        type="file"
                        accept="application/pdf"
                        onChange={(event) =>
                            setData('pdf', event.target.files?.[0] ?? null)
                        }
                    />
                </Field>
                {plan?.pdf_url && (
                    <div className="flex flex-wrap items-center gap-5 text-sm md:col-span-2">
                        <a
                            href={plan.pdf_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline"
                        >
                            Open current PDF
                        </a>
                        <label
                            htmlFor="remove_pdf"
                            className="flex items-center gap-2"
                        >
                            <Checkbox
                                id="remove_pdf"
                                checked={data.remove_pdf}
                                onCheckedChange={(checked) =>
                                    setData('remove_pdf', checked === true)
                                }
                            />
                            Remove the PDF
                        </label>
                    </div>
                )}
            </FormSection>

            <FormSection
                title="Clickable areas"
                description="Mark rooms, or whole apartments on a full-floor plan. Visitors can choose them to see the name and size."
            >
                {plan ? (
                    <AreaEditor
                        image={plan.image_url}
                        width={plan.width}
                        height={plan.height}
                        areas={data.areas}
                        onChange={(next) => setData('areas', next)}
                        plans={otherPlans}
                        limits={limits}
                        errors={errors}
                        onDrawing={setDrawing}
                    />
                ) : (
                    <p className="text-sm text-muted-foreground md:col-span-2">
                        Save the plan first, then draw its areas here.
                    </p>
                )}
            </FormSection>

            <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-4">
                <Button type="submit" disabled={form.processing || drawing}>
                    {form.processing && <Loader2 className="animate-spin" />}
                    {plan ? 'Save changes' : 'Add floor plan'}
                </Button>
                {drawing && (
                    <p role="status" className="text-sm">
                        Finish or cancel the shape before saving.
                    </p>
                )}
                <Button asChild variant="ghost">
                    <Link href={projects.edit(project.id)}>
                        Back to {project.name}
                    </Link>
                </Button>
                {plan && (
                    <>
                        <Button asChild variant="ghost">
                            <a
                                href={project.url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <ExternalLink /> View on website
                            </a>
                        </Button>
                        <ConfirmDelete
                            url={
                                plans.destroy({
                                    project: project.id,
                                    plan: plan.id,
                                }).url
                            }
                            title={`Delete “${plan.title}”?`}
                            trigger={
                                <Button
                                    type="button"
                                    variant="ghost"
                                    className="text-destructive-foreground hover:text-destructive-foreground"
                                >
                                    Delete plan
                                </Button>
                            }
                        />
                    </>
                )}
            </div>
        </form>
    );
}

export default function FloorPlanPage(props: Props) {
    const { project, plan } = props;
    const title = plan ? plan.title : 'New floor plan';
    // Remounting after a save reloads the form with the values as stored.
    const [version, setVersion] = useState(0);

    setLayoutProps({
        breadcrumbs: [
            { title: 'Projects', href: projects.index().url },
            { title: project.name, href: projects.edit(project.id).url },
            {
                title,
                href: plan
                    ? plans.edit({ project: project.id, plan: plan.id }).url
                    : plans.create(project.id).url,
            },
        ],
    });

    return (
        <AdminPage title={title} description={project.name}>
            <Head title={`${title} · ${project.name}`} />
            <PlanForm
                key={`${plan?.id ?? 'new'}-${version}`}
                {...props}
                onSaved={() => setVersion((v) => v + 1)}
            />
        </AdminPage>
    );
}
