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

export type PropertyCard = {
    id: number;
    title: string;
    slug: string;
    url: string;
    listing_type: Labelled;
    status: Labelled;
    price: number | null;
    currency: string;
    price_formatted: string | null;
    bedrooms: number | null;
    bathrooms: number | null;
    area: string | null;
    area_unit: string;
    is_featured: boolean;
    property_type?: string;
    location?: string;
    thumbnail?: MediaItem | null;
};

export type PropertyDetail = PropertyCard & {
    reference_code: string | null;
    short_description: string | null;
    description_html: string;
    address: string | null;
    location_full: string;
    location_url: string;
    property_type_url: string;
    land_area: string | null;
    land_area_unit: string | null;
    year_built: number | null;
    latitude: number | null;
    longitude: number | null;
    published_at: string | null;
    images: MediaItem[];
    floor_plans: {
        id: number;
        title: string;
        area_label: string | null;
        description: string | null;
        media: MediaItem;
    }[];
    specifications: { label: string; value: string }[];
    amenities: { name: string; icon: string | null }[];
    video: {
        type: 'upload' | 'youtube' | 'vimeo';
        url: string;
        mime_type: string | null;
    } | null;
    project: { title: string; url: string } | null;
};

export type ProjectCard = {
    id: number;
    title: string;
    slug: string;
    url: string;
    tagline: string | null;
    short_description: string | null;
    status: Labelled;
    location?: string | null;
    starting_price_formatted: string | null;
    completion_date: string | null;
    cover_image?: MediaItem | null;
};

export type PostCard = {
    id: number;
    title: string;
    slug: string;
    url: string;
    excerpt: string;
    published_at: string | null;
    published_at_formatted: string | null;
    reading_minutes: number;
    category?: { name: string; url: string } | null;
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

export type Section<T = Record<string, unknown>> = {
    id: number;
    type: string;
    data: T;
};
