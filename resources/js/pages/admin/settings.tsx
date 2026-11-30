import { Head, Link, setLayoutProps, useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { AdminPage } from '@/components/admin/admin-page';
import {
    SchemaFields,
    SchemaFormProvider,
    useMediaMap,
} from '@/components/admin/schema-fields';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import settings from '@/routes/admin/settings';
import type { FieldDefinition, MediaMap } from '@/types';

type Props = {
    groups: { key: string; label: string }[];
    group: {
        key: string;
        label: string;
        description: string;
        fields: FieldDefinition[];
    };
    values: Record<string, unknown>;
    media: MediaMap;
};

function SettingsForm({
    group,
    values,
    media: initialMedia,
}: Omit<Props, 'groups'>) {
    const { media, registerMedia } = useMediaMap(initialMedia);
    // Settings fields are defined server-side, so values are loosely typed.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const form = useForm<Record<string, any>>(values);

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put(settings.update.url(group.key), { preserveScroll: true });
    }

    return (
        <SchemaFormProvider
            value={{
                errors: form.errors as Record<string, string>,
                sources: {},
                media,
                registerMedia,
            }}
        >
            <form
                onSubmit={submit}
                className="rounded-xl border bg-card p-5 md:p-6"
                noValidate
            >
                <h2 className="text-base font-semibold">{group.label}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    {group.description}
                </p>
                <SchemaFields
                    className="mt-6"
                    fields={group.fields}
                    values={form.data}
                    onChange={(name, value) => form.setData(name, value)}
                />
                <div className="mt-6 flex items-center gap-3 border-t pt-5">
                    <Button type="submit" disabled={form.processing}>
                        {form.processing && (
                            <Loader2 className="animate-spin" />
                        )}
                        Save {group.label.toLowerCase()} settings
                    </Button>
                    {form.recentlySuccessful && (
                        <span className="text-sm text-emerald-600">Saved.</span>
                    )}
                </div>
            </form>
        </SchemaFormProvider>
    );
}

export default function SettingsPage({ groups, group, values, media }: Props) {
    setLayoutProps({
        breadcrumbs: [
            { title: 'Settings', href: settings.edit() },
            { title: group.label, href: settings.edit(group.key) },
        ],
    });

    return (
        <AdminPage
            title="Website settings"
            description="Brand, contact details, theme, SEO defaults and chat widgets."
        >
            <Head title={`${group.label} settings`} />
            <div className="grid gap-6 lg:grid-cols-[13rem_1fr]">
                <nav aria-label="Settings sections">
                    <ul className="flex gap-1 overflow-x-auto lg:flex-col">
                        {groups.map((item) => (
                            <li key={item.key}>
                                <Link
                                    href={settings.edit(item.key)}
                                    preserveScroll
                                    className={cn(
                                        'block rounded-md px-3 py-2 text-sm whitespace-nowrap',
                                        item.key === group.key
                                            ? 'bg-muted font-medium'
                                            : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                                    )}
                                >
                                    {item.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
                <SettingsForm
                    key={group.key}
                    group={group}
                    values={values}
                    media={media}
                />
            </div>
        </AdminPage>
    );
}
