export type MediaItem = {
    id: number;
    type: 'image' | 'video' | 'document';
    url: string;
    srcset: string | null;
    alt: string;
    width: number | null;
    height: number | null;
    mime_type: string;
    name: string;
    caption?: string | null;
};

export type SeoData = {
    title: string;
    description: string | null;
    keywords: string | null;
    canonical: string | null;
    robots: string;
    og: Record<string, string>;
    twitter_card: string;
    breadcrumbs: { name: string; url: string }[];
    json_ld: string | null;
    verification: { google?: string; bing?: string };
};

export type MenuLink = {
    id: number;
    label: string;
    url: string;
    new_tab: boolean;
    children: MenuLink[];
};

export type SiteData = {
    name: string;
    tagline: string | null;
    description: string | null;
    logo: MediaItem | null;
    logo_inverse: MediaItem | null;
    favicon: string | null;
    contact: {
        email: string | null;
        phone: string | null;
        phone_secondary: string | null;
        address: string | null;
        city: string | null;
        country: string | null;
        hours: string | null;
    };
    header: {
        cta_label: string | null;
        cta_url: string | null;
        show_phone: boolean;
    };
    footer: {
        about: string | null;
        primary_heading: string | null;
        secondary_heading: string | null;
        show_social: boolean;
        trade_license: string | null;
        copyright: string;
    };
    theme: { primary: string; accent: string; surface: string };
    menus: Record<
        'header' | 'footer_primary' | 'footer_secondary' | 'footer_legal',
        MenuLink[]
    >;
    social: { platform: string; url: string; label: string }[];
    widgets: {
        whatsapp: { url: string; tooltip: string | null } | null;
        messenger: { url: string; tooltip: string | null } | null;
        position: 'left' | 'right';
        animate: boolean;
        show_mobile: boolean;
        show_desktop: boolean;
    };
};

export type Labelled = { value: string; label: string };

export type ProjectCard = {
    id: number;
    title: string;
    url: string;
    status: Labelled;
    address?: string | null;
    price?: number | null;
    location?: string | null;
    location_id?: number;
    cover_image?: MediaItem | null;
};

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type Paginated<T> = {
    data: T[];
    meta: {
        current_page: number;
        last_page: number;
        total: number;
        from?: number | null;
        to?: number | null;
    } | null;
    links: PaginationLink[];
};
