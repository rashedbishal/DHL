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
            sidebarOpen: boolean;
            popup: { image: string; link: string | null } | null;
            chat: { enabled: boolean; max: number };
            [key: string]: unknown;
        };
    }
}
