import type { MenuLink, SiteData } from '@/types';
import { SocialIcon } from './brand-icons';
import { SiteLogo } from './site-logo';
import { SmartLink } from './smart-link';

function LinkColumn({
    heading,
    links,
}: {
    heading: string | null;
    links: MenuLink[];
}) {
    if (links.length === 0) {
        return null;
    }

    return (
        <div>
            {heading && (
                <h2 className="mb-5 eyebrow text-paper/50">{heading}</h2>
            )}
            <ul className="flex flex-col gap-3">
                {links.map((link) => (
                    <li key={link.id}>
                        <SmartLink
                            href={link.url}
                            newTab={link.new_tab}
                            className="text-paper/80 transition-colors hover:text-paper"
                        >
                            {link.label}
                        </SmartLink>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function SiteFooter({ site }: { site: SiteData }) {
    const { contact, footer, menus, social } = site;

    return (
        <footer className="public-site-footer bg-ink text-paper">
            <div className="container-site grid gap-14 py-20 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
                <div className="max-w-sm">
                    <SiteLogo site={site} inverse />
                    {(footer.about || site.tagline) && (
                        <p className="mt-6 leading-relaxed text-paper/65">
                            {footer.about || site.tagline}
                        </p>
                    )}
                    {footer.show_social && social.length > 0 && (
                        <ul className="mt-8 flex flex-wrap gap-2">
                            {social.map((link) => (
                                <li key={link.url}>
                                    <a
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={link.label}
                                        className="inline-flex size-10 items-center justify-center rounded-full border border-paper/15 text-paper/80 transition-colors hover:border-paper hover:text-paper"
                                    >
                                        <SocialIcon
                                            platform={link.platform}
                                            className="size-4"
                                        />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <LinkColumn
                    heading={footer.primary_heading}
                    links={menus.footer_primary ?? []}
                />
                <LinkColumn
                    heading={footer.secondary_heading}
                    links={menus.footer_secondary ?? []}
                />

                <div>
                    <h2 className="mb-5 eyebrow text-paper/50">Contact</h2>
                    <address className="flex flex-col gap-3 text-paper/80 not-italic">
                        {contact.address && (
                            <p className="leading-relaxed whitespace-pre-line">
                                {contact.address}
                            </p>
                        )}
                        {/* The footer has its own number; the header's is the fallback. */}
                        {(contact.phone_secondary || contact.phone) && (
                            <a
                                href={`tel:${(contact.phone_secondary || contact.phone)!.replace(/[^\d+]/g, '')}`}
                                className="hover:text-paper"
                            >
                                {contact.phone_secondary || contact.phone}
                            </a>
                        )}
                        {contact.email && (
                            <a
                                href={`mailto:${contact.email}`}
                                className="hover:text-paper"
                            >
                                {contact.email}
                            </a>
                        )}
                        {contact.hours && (
                            <p className="text-sm text-paper/55">
                                {contact.hours}
                            </p>
                        )}
                    </address>
                </div>
            </div>
            <div className="border-t border-paper/10">
                <div className="container-site flex flex-col gap-4 py-6 text-sm text-paper/50 md:flex-row md:items-center md:justify-between">
                    <p>
                        {footer.copyright}
                        {footer.trade_license && (
                            <span className="block">
                                Trade License No: {footer.trade_license}
                            </span>
                        )}
                    </p>
                    {(menus.footer_legal ?? []).length > 0 && (
                        <ul className="flex flex-wrap gap-x-6 gap-y-2">
                            {menus.footer_legal.map((link) => (
                                <li key={link.id}>
                                    <SmartLink
                                        href={link.url}
                                        newTab={link.new_tab}
                                        className="hover:text-paper"
                                    >
                                        {link.label}
                                    </SmartLink>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </footer>
    );
}
