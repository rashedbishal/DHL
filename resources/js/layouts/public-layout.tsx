import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { AiChat } from '@/components/site/ai-chat';
import { ChatWidgets } from '@/components/site/chat-widgets';
import { PromoPopup } from '@/components/site/promo-popup';
import { Seo } from '@/components/site/seo';
import { SiteFooter } from '@/components/site/site-footer';
import { SiteHeader } from '@/components/site/site-header';
import { useReveal } from '@/hooks/use-reveal';
import { cn } from '@/lib/utils';
import type { SeoData } from '@/types';

type LayoutProps = {
    seo?: SeoData;
    page?: { overlay_header?: boolean };
};

export default function PublicLayout({ children }: { children: ReactNode }) {
    const { site, seo, page } = usePage<LayoutProps>().props;
    const { url } = usePage();
    const overlay = Boolean(page?.overlay_header);

    useReveal(url);

    return (
        <div className="flex min-h-screen flex-col bg-sand font-sans text-ink antialiased selection:bg-brass/30">
            <Seo seo={seo} />
            <SiteHeader site={site} overlay={overlay} />
            <main
                id="main"
                tabIndex={-1}
                className={cn(
                    'flex-1 outline-none',
                    !overlay && 'pt-18 md:pt-20',
                )}
            >
                {children}
            </main>
            <SiteFooter site={site} />
            <ChatWidgets widgets={site.widgets} />
            <AiChat />
            <PromoPopup />
        </div>
    );
}
