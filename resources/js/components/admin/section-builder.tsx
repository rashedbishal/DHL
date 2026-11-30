import {
    ChevronDown,
    ChevronUp,
    Eye,
    EyeOff,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { SchemaFields } from '@/components/admin/schema-fields';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { SectionDefinition } from '@/types';

export type EditableSection = {
    id: number | null;
    type: string;
    name: string | null;
    is_enabled: boolean;
    data: Record<string, unknown>;
    key?: string;
};

export function SectionBuilder({
    sections,
    catalogue,
    errors,
    onChange,
}: {
    sections: EditableSection[];
    catalogue: SectionDefinition[];
    errors: Record<string, string>;
    onChange: (sections: EditableSection[]) => void;
}) {
    const [openKey, setOpenKey] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const byType = Object.fromEntries(
        catalogue.map((definition) => [definition.type, definition]),
    );
    const keyOf = (section: EditableSection, index: number) =>
        section.key ?? (section.id ? `s${section.id}` : `n${index}`);

    const update = (index: number, patch: Partial<EditableSection>) =>
        onChange(
            sections.map((section, position) =>
                position === index ? { ...section, ...patch } : section,
            ),
        );

    const move = (index: number, delta: number) => {
        const next = [...sections];
        const [section] = next.splice(index, 1);
        next.splice(index + delta, 0, section);
        onChange(next);
    };

    function add(definition: SectionDefinition) {
        const key = `new-${Date.now()}`;
        onChange([
            ...sections,
            {
                id: null,
                key,
                type: definition.type,
                name: null,
                is_enabled: true,
                data: structuredClone(definition.defaults),
            },
        ]);
        setOpenKey(key);
        setAdding(false);
    }

    return (
        <section className="rounded-xl border bg-card p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold">Sections</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Build the page from reorderable content blocks. Hidden
                        sections stay saved but are not shown.
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAdding(true)}
                >
                    <Plus /> Add section
                </Button>
            </div>

            {errors.sections && (
                <p className="mt-3 text-sm text-destructive">
                    {errors.sections}
                </p>
            )}

            <ol className="mt-5 grid gap-3">
                {sections.length === 0 && (
                    <li className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
                        No sections yet.
                    </li>
                )}
                {sections.map((section, index) => {
                    const definition = byType[section.type];
                    const key = keyOf(section, index);
                    const open = openKey === key;
                    const hasErrors = Object.keys(errors).some((errorKey) =>
                        errorKey.startsWith(`sections.${index}.`),
                    );
                    const heading =
                        (section.data.heading as string | undefined) || null;

                    return (
                        <li
                            key={key}
                            className={cn(
                                'rounded-lg border',
                                !section.is_enabled && 'opacity-60',
                                hasErrors && 'border-destructive',
                            )}
                        >
                            <div className="flex items-center gap-2 p-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setOpenKey(open ? null : key)
                                    }
                                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                    aria-expanded={open}
                                >
                                    <Badge
                                        variant="secondary"
                                        className="shrink-0"
                                    >
                                        {definition?.label ?? section.type}
                                    </Badge>
                                    <span className="truncate text-sm">
                                        {section.name || heading || (
                                            <span className="text-muted-foreground">
                                                Untitled
                                            </span>
                                        )}
                                    </span>
                                    {hasErrors && (
                                        <span className="text-xs text-destructive">
                                            Has errors
                                        </span>
                                    )}
                                </button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    onClick={() =>
                                        update(index, {
                                            is_enabled: !section.is_enabled,
                                        })
                                    }
                                    aria-label={
                                        section.is_enabled
                                            ? 'Hide section'
                                            : 'Show section'
                                    }
                                >
                                    {section.is_enabled ? <Eye /> : <EyeOff />}
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    disabled={index === 0}
                                    onClick={() => move(index, -1)}
                                    aria-label="Move up"
                                >
                                    <ChevronUp />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    disabled={index === sections.length - 1}
                                    onClick={() => move(index, 1)}
                                    aria-label="Move down"
                                >
                                    <ChevronDown />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                'Remove this section? It will be deleted when you save the page.',
                                            )
                                        ) {
                                            onChange(
                                                sections.filter(
                                                    (_, position) =>
                                                        position !== index,
                                                ),
                                            );
                                        }
                                    }}
                                    aria-label="Remove section"
                                >
                                    <Trash2 className="text-destructive" />
                                </Button>
                            </div>
                            {open && definition && (
                                <div className="grid gap-5 border-t p-4">
                                    <p className="text-sm text-muted-foreground">
                                        {definition.description}
                                    </p>
                                    <label className="grid gap-2 text-sm font-medium">
                                        Internal name (optional)
                                        <Input
                                            value={section.name ?? ''}
                                            maxLength={120}
                                            onChange={(event) =>
                                                update(index, {
                                                    name:
                                                        event.target.value ||
                                                        null,
                                                })
                                            }
                                        />
                                    </label>
                                    <SchemaFields
                                        fields={definition.fields}
                                        values={section.data}
                                        path={`sections.${index}.data`}
                                        onChange={(name, value) =>
                                            update(index, {
                                                data: {
                                                    ...section.data,
                                                    [name]: value,
                                                },
                                            })
                                        }
                                    />
                                </div>
                            )}
                        </li>
                    );
                })}
            </ol>

            <Dialog open={adding} onOpenChange={setAdding}>
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Add a section</DialogTitle>
                        <DialogDescription>
                            Choose the type of content block to add to this
                            page.
                        </DialogDescription>
                    </DialogHeader>
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {catalogue.map((definition) => (
                            <li key={definition.type}>
                                <button
                                    type="button"
                                    onClick={() => add(definition)}
                                    className="h-full w-full rounded-lg border p-4 text-left transition hover:border-primary hover:bg-muted/40"
                                >
                                    <span className="block font-medium">
                                        {definition.label}
                                    </span>
                                    <span className="mt-1 block text-sm text-muted-foreground">
                                        {definition.description}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </DialogContent>
            </Dialog>
        </section>
    );
}
