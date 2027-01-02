import { usePage } from '@inertiajs/react';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { AiChat } from '@/components/site/ai-chat';
import { ChatWidgets } from '@/components/site/chat-widgets';
import { PromoPopup } from '@/components/site/promo-popup';
import { Seo } from '@/components/site/seo';
import { SiteClosing } from '@/components/site/site-closing';
import { SiteHeader } from '@/components/site/site-header';
import { usePracticeMotion } from '@/hooks/use-practice-motion';
import { useReveal } from '@/hooks/use-reveal';
import { cn } from '@/lib/utils';
import type { SeoData } from '@/types';

type LayoutProps = {
    seo?: SeoData;
    page?: { overlay_header?: boolean };
    /** Pages with their own closing words, set in the CMS. */
    content?: { cta_heading?: string; cta_text?: string };
};

export default function PublicLayout({ children }: { children: ReactNode }) {
    const { site, seo, page, content } = usePage<LayoutProps>().props;
    const { url } = usePage();
    const overlay = Boolean(page?.overlay_header);
    const isHome = url.split('?')[0] === '/';

    const shell = useRef<HTMLDivElement>(null);

    useReveal(url);
    usePracticeMotion(shell, url);

    return (
        <div
            ref={shell}
            className={cn(
                'public-editorial-shell practice-motion-ready flex min-h-screen flex-col bg-sand font-sans text-ink antialiased selection:bg-action selection:text-on-action',
                isHome && 'public-home-shell',
            )}
        >
            <div className="practice-progress">
                <span />
            </div>
            <Seo seo={seo} />
            <SiteHeader site={site} />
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
            {!isHome && (
                <SiteClosing
                    site={site}
                    heading={content?.cta_heading}
                    text={content?.cta_text}
                />
            )}
            <ChatWidgets widgets={site.widgets} />
            <AiChat />
            <PromoPopup />
        </div>
    );
}
