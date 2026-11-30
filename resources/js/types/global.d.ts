import type { Auth } from '@/types/auth';
import type { SiteData } from '@/types/site';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            site: SiteData;
            admin: { unread_inquiries: number } | null;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
