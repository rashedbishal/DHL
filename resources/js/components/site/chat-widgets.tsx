import { cn } from '@/lib/utils';
import type { SiteData } from '@/types';
import { MessengerIcon, WhatsAppIcon } from './brand-icons';

/**
 * Floating WhatsApp / Messenger buttons. Plain links (no third-party scripts),
 * placed clear of content with safe-area insets and a subtle, finite pulse.
 */
export function ChatWidgets({ widgets }: { widgets: SiteData['widgets'] }) {
    const items = [
        widgets.whatsapp && {
            key: 'whatsapp',
            href: widgets.whatsapp.url,
            label: widgets.whatsapp.tooltip || 'Chat on WhatsApp',
            className: 'bg-[#1f9d55] text-white',
            Icon: WhatsAppIcon,
        },
        widgets.messenger && {
            key: 'messenger',
            href: widgets.messenger.url,
            label: widgets.messenger.tooltip || 'Message us on Messenger',
            className: 'bg-[#0a7cff] text-white',
            Icon: MessengerIcon,
        },
    ].filter(Boolean) as {
        key: string;
        href: string;
        label: string;
        className: string;
        Icon: typeof WhatsAppIcon;
    }[];

    if (items.length === 0 || (!widgets.show_mobile && !widgets.show_desktop)) {
        return null;
    }

    const left = widgets.position === 'left';

    return (
        <div
            className={cn(
                'fixed z-30 flex flex-col gap-3',
                'bottom-[max(1.25rem,env(safe-area-inset-bottom))]',
                left
                    ? 'left-[max(1.25rem,env(safe-area-inset-left))]'
                    : 'right-[max(1.25rem,env(safe-area-inset-right))]',
                !widgets.show_mobile && 'max-md:hidden',
                !widgets.show_desktop && 'md:hidden',
            )}
        >
            {items.map(({ key, href, label, className, Icon }, index) => (
                <a
                    key={key}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className={cn(
                        'group/widget relative inline-flex size-13 items-center justify-center rounded-full shadow-[0_12px_28px_-10px_rgb(0_0_0/0.45)] transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink',
                        className,
                        widgets.animate && 'motion-safe:animate-widget-pulse',
                    )}
                    style={
                        widgets.animate
                            ? { animationDelay: `${2 + index * 0.6}s` }
                            : undefined
                    }
                >
                    <Icon className="size-6" />
                    <span
                        role="tooltip"
                        className={cn(
                            'pointer-events-none absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-paper opacity-0 transition-opacity duration-300 group-hover/widget:opacity-100 group-focus-visible/widget:opacity-100 md:block',
                            left ? 'left-full ml-3' : 'right-full mr-3',
                        )}
                    >
                        {label}
                    </span>
                </a>
            ))}
        </div>
    );
}
