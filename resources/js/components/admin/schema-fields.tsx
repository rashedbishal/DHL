import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    ImagePlus,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { createContext, useContext, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type {
    FieldDefinition,
    MediaItem,
    MediaMap,
    OptionSources,
} from '@/types';
import { selectClass } from './admin-page';
import { MediaPicker, MediaThumb } from './media-picker';

type Values = Record<string, unknown>;

type FormContextValue = {
    errors: Record<string, string>;
    sources: OptionSources;
    media: MediaMap;
    registerMedia: (items: MediaItem[]) => void;
};

const SchemaFormContext = createContext<FormContextValue>({
    errors: {},
    sources: {},
    media: {},
    registerMedia: () => undefined,
});

export function SchemaFormProvider({
    value,
    children,
}: {
    value: FormContextValue;
    children: React.ReactNode;
}) {
    return (
        <SchemaFormContext.Provider value={value}>
            {children}
        </SchemaFormContext.Provider>
    );
}

/** Keeps a growing map of media payloads so previews survive picker selections. */
export function useMediaMap(initial: MediaMap | MediaItem[] | undefined) {
    const [media, setMedia] = useState<MediaMap>(() =>
        Array.isArray(initial)
            ? Object.fromEntries(initial.map((item) => [item.id, item]))
            : { ...initial },
    );

    const registerMedia = (items: MediaItem[]) =>
        setMedia((current) => ({
            ...current,
            ...Object.fromEntries(items.map((item) => [item.id, item])),
        }));

    return { media, registerMedia };
}

export function SchemaFields({
    fields,
    values,
    onChange,
    path = '',
    className,
}: {
    fields: FieldDefinition[];
    values: Values;
    onChange: (name: string, value: unknown) => void;
    path?: string;
    className?: string;
}) {
    return (
        <div className={cn('grid gap-5 md:grid-cols-2', className)}>
            {fields.map((field) => (
                <FieldInput
                    key={field.name}
                    field={field}
                    value={values?.[field.name]}
                    onChange={(value) => onChange(field.name, value)}
                    errorKey={path ? `${path}.${field.name}` : field.name}
                />
            ))}
        </div>
    );
}

const WIDE_TYPES = ['textarea', 'markdown', 'images', 'repeater', 'checkboxes'];

export function FieldInput({
    field,
    value,
    onChange,
    errorKey,
}: {
    field: FieldDefinition;
    value: unknown;
    onChange: (value: unknown) => void;
    errorKey: string;
}) {
    const { errors } = useContext(SchemaFormContext);
    const id = `field-${errorKey.replace(/\./g, '-')}`;
    const error =
        errors[errorKey] ??
        (field.type === 'images' || field.type === 'checkboxes'
            ? Object.entries(errors).find(([key]) =>
                  key.startsWith(`${errorKey}.`),
              )?.[1]
            : undefined);
    const wide =
        WIDE_TYPES.includes(field.type) ||
        (field.type === 'image' && field.name.includes('background'));

    if (field.type === 'boolean') {
        return (
            <div className="flex items-start gap-3 md:col-span-2">
                <Checkbox
                    id={id}
                    checked={Boolean(value)}
                    onCheckedChange={(checked) => onChange(checked === true)}
                    className="mt-0.5"
                />
                <div className="grid gap-1">
                    <Label htmlFor={id} className="font-normal">
                        {field.label}
                    </Label>
                    {field.help && (
                        <p className="text-xs text-muted-foreground">
                            {field.help}
                        </p>
                    )}
                    <InputError message={error} />
                </div>
            </div>
        );
    }

    return (
        <div
            className={cn('grid content-start gap-2', wide && 'md:col-span-2')}
        >
            {field.type !== 'repeater' && (
                <Label htmlFor={id}>
                    {field.label}
                    {field.required && (
                        <span className="text-destructive"> *</span>
                    )}
                </Label>
            )}
            <Control
                field={field}
                id={id}
                value={value}
                onChange={onChange}
                errorKey={errorKey}
                invalid={Boolean(error)}
            />
            {field.help && field.type !== 'repeater' && (
                <p className="text-xs text-muted-foreground">{field.help}</p>
            )}
            <InputError message={error} />
        </div>
    );
}

function Control({
    field,
    id,
    value,
    onChange,
    errorKey,
    invalid,
}: {
    field: FieldDefinition;
    id: string;
    value: unknown;
    onChange: (value: unknown) => void;
    errorKey: string;
    invalid: boolean;
}) {
    const { sources } = useContext(SchemaFormContext);
    const text =
        typeof value === 'string' || typeof value === 'number'
            ? String(value)
            : '';
    const common = { id, 'aria-invalid': invalid || undefined };

    switch (field.type) {
        case 'textarea':
            return (
                <Textarea
                    {...common}
                    value={text}
                    maxLength={field.max}
                    rows={3}
                    placeholder={field.placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            );
        case 'markdown':
            return (
                <>
                    <Textarea
                        {...common}
                        value={text}
                        maxLength={field.max}
                        rows={10}
                        className="min-h-48 font-mono text-[0.83rem] leading-relaxed"
                        onChange={(event) => onChange(event.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                        Formatting: <code>## Heading</code>,{' '}
                        <code>**bold**</code>, <code>*italic*</code>,{' '}
                        <code>[link](/page)</code>, <code>- list item</code>.
                        HTML is not allowed.
                    </p>
                </>
            );
        case 'number':
            return (
                <Input
                    {...common}
                    type="number"
                    value={text}
                    min={field.min_value}
                    max={field.max_value}
                    step="any"
                    onChange={(event) =>
                        onChange(
                            event.target.value === ''
                                ? null
                                : Number(event.target.value),
                        )
                    }
                />
            );
        case 'color':
            return (
                <div className="flex items-center gap-3">
                    <input
                        type="color"
                        value={text || '#000000'}
                        onChange={(event) => onChange(event.target.value)}
                        className="h-9 w-14 cursor-pointer rounded border bg-transparent"
                        aria-label={`${field.label} picker`}
                    />
                    <Input
                        {...common}
                        value={text}
                        onChange={(event) => onChange(event.target.value)}
                        maxLength={7}
                        className="max-w-32 font-mono"
                    />
                </div>
            );
        case 'select': {
            const options = field.source
                ? (sources[field.source] ?? [])
                : (field.options ?? []);

            return (
                <select
                    {...common}
                    value={text}
                    onChange={(event) =>
                        onChange(
                            event.target.value === ''
                                ? null
                                : event.target.value,
                        )
                    }
                    className={selectClass}
                >
                    <option value="">
                        {field.required ? 'Select…' : '— None —'}
                    </option>
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            );
        }
        case 'checkboxes': {
            const options = field.source
                ? (sources[field.source] ?? [])
                : (field.options ?? []);
            const selected = new Set(
                ((value as (string | number)[] | undefined) ?? []).map(String),
            );

            return (
                <div className="grid gap-2 rounded-md border p-3 sm:grid-cols-2 lg:grid-cols-3">
                    {options.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No options yet.
                        </p>
                    )}
                    {options.map((option) => {
                        const optionId = `${id}-${option.value}`;

                        return (
                            <label
                                key={option.value}
                                htmlFor={optionId}
                                className="flex items-center gap-2 text-sm"
                            >
                                <Checkbox
                                    id={optionId}
                                    checked={selected.has(String(option.value))}
                                    onCheckedChange={(checked) => {
                                        const next = new Set(selected);
                                        if (checked === true) {
                                            next.add(String(option.value));
                                        } else {
                                            next.delete(String(option.value));
                                        }
                                        onChange(
                                            options
                                                .filter((item) =>
                                                    next.has(
                                                        String(item.value),
                                                    ),
                                                )
                                                .map((item) => item.value),
                                        );
                                    }}
                                />
                                {option.label}
                            </label>
                        );
                    })}
                </div>
            );
        }
        case 'date':
            return (
                <Input
                    {...common}
                    type="date"
                    value={text.slice(0, 10)}
                    onChange={(event) => onChange(event.target.value || null)}
                />
            );
        case 'datetime':
            return (
                <Input
                    {...common}
                    type="datetime-local"
                    value={text.slice(0, 16)}
                    onChange={(event) => onChange(event.target.value || null)}
                />
            );
        case 'password':
            return (
                <Input
                    {...common}
                    type="password"
                    value={text}
                    autoComplete="new-password"
                    onChange={(event) => onChange(event.target.value)}
                />
            );
        case 'email':
            return (
                <Input
                    {...common}
                    type="email"
                    value={text}
                    maxLength={field.max}
                    placeholder={field.placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            );
        case 'url':
            return (
                <Input
                    {...common}
                    type="text"
                    inputMode="url"
                    value={text}
                    maxLength={field.max}
                    placeholder={
                        field.placeholder ??
                        (field.absolute ? 'https://' : '/page or https://')
                    }
                    onChange={(event) => onChange(event.target.value)}
                />
            );
        case 'image':
        case 'video':
        case 'document':
            return (
                <SingleMedia
                    type={field.type}
                    value={(value as number | null) ?? null}
                    onChange={onChange}
                />
            );
        case 'images':
            return (
                <MultiMedia
                    value={(value as number[] | undefined) ?? []}
                    onChange={onChange}
                />
            );
        case 'repeater':
            return (
                <Repeater
                    field={field}
                    value={(value as Values[] | undefined) ?? []}
                    onChange={onChange}
                    errorKey={errorKey}
                />
            );
        default:
            return (
                <Input
                    {...common}
                    value={text}
                    maxLength={field.max}
                    placeholder={field.placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            );
    }
}

function SingleMedia({
    type,
    value,
    onChange,
}: {
    type: 'image' | 'video' | 'document';
    value: number | null;
    onChange: (value: unknown) => void;
}) {
    const { media, registerMedia } = useContext(SchemaFormContext);
    const [open, setOpen] = useState(false);
    const current = value ? media[value] : null;

    return (
        <div className="flex items-center gap-4">
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed bg-muted/40 hover:border-primary"
                aria-label={current ? 'Change file' : 'Choose file'}
            >
                {current ? (
                    <MediaThumb media={current} />
                ) : (
                    <ImagePlus className="size-6 text-muted-foreground" />
                )}
            </button>
            <div className="flex flex-col gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOpen(true)}
                >
                    {current ? 'Change' : 'Choose'}
                </Button>
                {value && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onChange(null)}
                    >
                        <X /> Remove
                    </Button>
                )}
            </div>
            <MediaPicker
                open={open}
                onOpenChange={setOpen}
                type={type}
                onSelect={(items) => {
                    registerMedia(items);
                    onChange(items[0]?.id ?? null);
                }}
            />
        </div>
    );
}

function MultiMedia({
    value,
    onChange,
}: {
    value: number[];
    onChange: (value: unknown) => void;
}) {
    const { media, registerMedia } = useContext(SchemaFormContext);
    const [open, setOpen] = useState(false);

    const move = (index: number, delta: number) => {
        const next = [...value];
        const [item] = next.splice(index, 1);
        next.splice(index + delta, 0, item);
        onChange(next);
    };

    return (
        <div className="grid gap-3">
            {value.length > 0 && (
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {value.map((id, index) => (
                        <li
                            key={`${id}-${index}`}
                            className="group relative aspect-square overflow-hidden rounded-md border"
                        >
                            {media[id] ? (
                                <MediaThumb media={media[id]} />
                            ) : (
                                <div className="h-full w-full bg-muted" />
                            )}
                            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/55 p-1 opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100">
                                <button
                                    type="button"
                                    className="rounded p-1 text-white disabled:opacity-30"
                                    disabled={index === 0}
                                    onClick={() => move(index, -1)}
                                    aria-label="Move left"
                                >
                                    <ArrowLeft className="size-3.5" />
                                </button>
                                <button
                                    type="button"
                                    className="rounded p-1 text-white"
                                    onClick={() =>
                                        onChange(
                                            value.filter(
                                                (_, position) =>
                                                    position !== index,
                                            ),
                                        )
                                    }
                                    aria-label="Remove"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                                <button
                                    type="button"
                                    className="rounded p-1 text-white disabled:opacity-30"
                                    disabled={index === value.length - 1}
                                    onClick={() => move(index, 1)}
                                    aria-label="Move right"
                                >
                                    <ArrowRight className="size-3.5" />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            <div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOpen(true)}
                >
                    <ImagePlus /> Add images
                </Button>
            </div>
            <MediaPicker
                open={open}
                onOpenChange={setOpen}
                type="image"
                multiple
                onSelect={(items) => {
                    registerMedia(items);
                    onChange([
                        ...value,
                        ...items
                            .map((item) => item.id)
                            .filter((id) => !value.includes(id)),
                    ]);
                }}
            />
        </div>
    );
}

function emptyRow(fields: FieldDefinition[]): Values {
    return Object.fromEntries(
        fields.map((field) => [
            field.name,
            field.default ??
                (['images', 'repeater', 'checkboxes'].includes(field.type)
                    ? []
                    : field.type === 'boolean'
                      ? false
                      : null),
        ]),
    );
}

function Repeater({
    field,
    value,
    onChange,
    errorKey,
}: {
    field: FieldDefinition;
    value: Values[];
    onChange: (value: unknown) => void;
    errorKey: string;
}) {
    const fields = field.fields ?? [];
    const max = field.max_items ?? 12;

    const update = (index: number, name: string, fieldValue: unknown) =>
        onChange(
            value.map((row, position) =>
                position === index ? { ...row, [name]: fieldValue } : row,
            ),
        );

    const move = (index: number, delta: number) => {
        const next = [...value];
        const [row] = next.splice(index, 1);
        next.splice(index + delta, 0, row);
        onChange(next);
    };

    return (
        <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">
                {field.label}
                <span className="ml-2 font-normal text-muted-foreground">
                    {value.length}/{max}
                </span>
            </legend>
            {field.help && (
                <p className="-mt-1 text-xs text-muted-foreground">
                    {field.help}
                </p>
            )}
            {value.map((row, index) => (
                <div key={index} className="rounded-lg border bg-muted/20 p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            {field.label} #{index + 1}
                        </span>
                        <div className="flex gap-1">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                disabled={index === 0}
                                onClick={() => move(index, -1)}
                                aria-label="Move up"
                            >
                                <ArrowUp />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                disabled={index === value.length - 1}
                                onClick={() => move(index, 1)}
                                aria-label="Move down"
                            >
                                <ArrowDown />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-7"
                                onClick={() =>
                                    onChange(
                                        value.filter(
                                            (_, position) => position !== index,
                                        ),
                                    )
                                }
                                aria-label="Remove"
                            >
                                <Trash2 className="text-destructive" />
                            </Button>
                        </div>
                    </div>
                    <SchemaFields
                        fields={fields}
                        values={row}
                        path={`${errorKey}.${index}`}
                        onChange={(name, fieldValue) =>
                            update(index, name, fieldValue)
                        }
                    />
                </div>
            ))}
            {value.length < max && (
                <div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onChange([...value, emptyRow(fields)])}
                    >
                        <Plus /> Add{' '}
                        {field.label.toLowerCase().replace(/s$/, '')}
                    </Button>
                </div>
            )}
        </fieldset>
    );
}
