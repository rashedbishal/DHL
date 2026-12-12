export type FieldOption = { value: string | number; label: string };

export type FieldDefinition = {
    type:
        | 'text'
        | 'email'
        | 'textarea'
        | 'url'
        | 'number'
        | 'boolean'
        | 'select'
        | 'date'
        | 'image'
        | 'video'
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
