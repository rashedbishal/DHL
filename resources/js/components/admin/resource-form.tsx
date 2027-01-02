import { Link, useForm } from '@inertiajs/react';
import { ExternalLink, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { ConfirmDelete } from '@/components/admin/confirm-delete';
import {
    SchemaFields,
    SchemaFormProvider,
} from '@/components/admin/schema-fields';
import { Button } from '@/components/ui/button';
import type { FieldGroup, ResourceMeta } from '@/types';

export type ResourceFormProps = {
    resource: ResourceMeta;
    item: {
        id: number | string;
        title: string;
        view_url: string | null;
        can_delete: boolean;
    } | null;
    groups: FieldGroup[];
    values: Record<string, unknown>;
    /** Where the form is sent, when it is not `base` or `base/{id}`. */
    submitUrl?: string | null;
};

// Field definitions come from the server, so form values are intentionally loosely typed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FormData = Record<string, any>;

/**
 * Generic create/edit form driven by server-side field definitions.
 */
export function ResourceForm({
    resource,
    item,
    groups,
    values,
    submitUrl,
}: ResourceFormProps) {
    const form = useForm<FormData>(values);
    const errors = form.errors as Record<string, string>;

    const uploads = groups
        .flatMap((group) => group.fields)
        .filter((field) => field.type === 'image' || field.type === 'video');
    // Changing the key empties the file inputs after a successful save.
    const [version, setVersion] = useState(0);

    function submit(event: FormEvent) {
        event.preventDefault();

        const url =
            submitUrl ??
            (item ? `${resource.routes.base}/${item.id}` : null) ??
            resource.routes.base;

        // Files cannot be sent with PUT, so updates are posted with a method field.
        form.transform((data: FormData) =>
            item ? { ...data, _method: 'put' } : data,
        );
        form.post(url as string, {
            preserveScroll: true,
            forceFormData: uploads.length > 0,
            onSuccess: (page) => {
                const toast = page.flash?.toast as { type: string } | undefined;

                if (toast?.type === 'error' || uploads.length === 0) {
                    return;
                }

                // Without this the chosen files would be uploaded again next time.
                form.setData((data: FormData) => ({
                    ...data,
                    ...Object.fromEntries(
                        uploads.map((field) => [field.name, null]),
                    ),
                }));
                setVersion((current) => current + 1);
            },
        });
    }

    const errorCount = Object.keys(errors).length;

    return (
        <SchemaFormProvider value={errors}>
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
                    {groups.map((group) => (
                        <section
                            key={`${group.title}-${version}`}
                            className="rounded-xl border bg-card p-5 md:p-6"
                        >
                            <h2 className="text-base font-semibold">
                                {group.title}
                            </h2>
                            {group.description && (
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {group.description}
                                </p>
                            )}
                            <SchemaFields
                                className="mt-5"
                                fields={group.fields}
                                values={form.data}
                                onChange={(name, value) =>
                                    form.setData(name, value)
                                }
                            />
                        </section>
                    ))}
                </div>

                <aside className="order-first xl:order-last">
                    <div className="sticky top-4 grid gap-3 rounded-xl border bg-card p-5">
                        <Button
                            type="submit"
                            disabled={form.processing}
                            className="w-full"
                        >
                            {form.processing && (
                                <Loader2 className="animate-spin" />
                            )}
                            {item
                                ? 'Save changes'
                                : `Create ${resource.singular.toLowerCase()}`}
                        </Button>
                        {form.isDirty && !form.processing && (
                            <p className="text-center text-xs text-muted-foreground">
                                You have unsaved changes.
                            </p>
                        )}
                        {form.recentlySuccessful && (
                            <p className="text-center text-xs text-emerald-700 dark:text-emerald-400">
                                Saved.
                            </p>
                        )}
                        {item?.view_url && (
                            <Button
                                asChild
                                variant="outline"
                                className="w-full"
                            >
                                <a
                                    href={item.view_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <ExternalLink /> View on website
                                </a>
                            </Button>
                        )}
                        {resource.routes.index && (
                            <Button asChild variant="ghost" className="w-full">
                                <Link href={resource.routes.index}>
                                    Back to {resource.title.toLowerCase()}
                                </Link>
                            </Button>
                        )}
                        {item &&
                            item.can_delete &&
                            resource.capabilities.delete && (
                                <ConfirmDelete
                                    url={`${resource.routes.base}/${item.id}`}
                                    title={`Delete “${item.title}”?`}
                                    trigger={
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            className="w-full text-destructive-foreground hover:text-destructive-foreground"
                                        >
                                            Delete{' '}
                                            {resource.singular.toLowerCase()}
                                        </Button>
                                    }
                                />
                            )}
                    </div>
                </aside>
            </form>
        </SchemaFormProvider>
    );
}
