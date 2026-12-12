import type { MediaItem } from './site';

export type FieldOption = { value: string | number; label: string };

export type FieldDefinition = {
    type:
        | 'text'
        | 'email'
        | 'textarea'
        | 'markdown'
        | 'url'
        | 'number'
        | 'boolean'
        | 'color'
        | 'select'
        | 'checkboxes'
        | 'date'
        | 'datetime'
        | 'password'
        | 'image'
        | 'images'
        | 'video'
        | 'document'
        | 'richtext'
        | 'repeater';
    name: string;
    label: string;
    required?: boolean;
    max?: number;
    min_value?: number;
    max_value?: number;
    default?: unknown;
    help?: string;
    placeholder?: string;
    options?: FieldOption[];
    source?: string;
    fields?: FieldDefinition[];
    max_items?: number;
    absolute?: boolean;
    /** Upload fields: key of IMAGE_SPECS, size limit, current file, formats. */
    spec?: string;
    max_kb?: number;
    current?: string;
    accept?: string;
    /** Only shown while these sibling values match. */
    show_if?: Record<string, string>;
    /** A repeater whose rows cannot be added, removed or moved. */
    fixed?: boolean;
};

export type FieldGroup = {
    title: string;
    description?: string;
    fields: FieldDefinition[];
};

export type OptionSources = Record<string, FieldOption[]>;

export type MediaMap = Record<number, MediaItem>;

export type ResourceMeta = {
    title: string;
    singular: string;
    description?: string;
    capabilities: {
        create: boolean;
        delete: boolean;
        row_link: 'edit' | 'show';
    };
    routes: { index: string; create: string | null; base: string };
};

export type SectionDefinition = {
    type: string;
    label: string;
    description: string;
    fields: FieldDefinition[];
    defaults: Record<string, unknown>;
};
