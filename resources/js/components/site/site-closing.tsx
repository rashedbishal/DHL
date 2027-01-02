import type { ReactNode } from 'react';
import heroReference from '@/assets/practice/hero-exterior.webp';
import { SiteButton } from '@/components/site/site-button';
import { SmartLink } from '@/components/site/smart-link';
import { Display, Pill } from '@/components/site/practice-ui';
import type { SiteData } from '@/types';

/**
 * The practice closing block: call to action over a full-bleed image, with the
 * site footer (brand, links, contact, legal) laid over its bottom edge.
 */
export function SiteClosing({
    site,
    eyebrow,
    heading,
    text,
}: {
    site: SiteData;
    eyebrow?: string;
    heading?: ReactNode;
    text?: string | null;
}) {
    const logo = site.logo;

    return (
        <section className="practice-closing practice-dark theme-dark text-ivory">
            <div
                className="practice-closing-image practice-parallax"
                style={{
                    backgroundImage: `url(${heroReference})`,
                }}
            />
            <div className="practice-shade" />
            <div className="practice-closing-copy practice-reveal">
                <span className="practice-eyebrow">
                    {eyebrow ?? 'Find your next place'}
                </span>
                <Display>
                    {heading || (
                        <>
                            Come home
                            <br />
                            <em>to something</em>
                            <br />
                            considered.
                        </>
                    )}
                </Display>
                {text && <p className="practice-closing-text">{text}</p>}
                <div className="flex flex-wrap gap-3">
                    <Pill href="/contact">Contact us</Pill>
                    <SiteButton
                        href="/properties"
                        variant="outline-light"
                        className="bg-night/40"
                    >
                        View properties
                    </SiteButton>
                </div>
            </div>
            <footer className="practice-closing-footer">
                <div>
                    {logo ? (
                        <img
                            src={logo.url}
                            alt={site.name}
                            width={logo.width ?? undefined}
                            height={logo.height ?? undefined}
                            loading="lazy"
                            className="h-24 w-auto max-w-56 rounded-md bg-white object-contain p-2"
                        />
                    ) : (
                        <strong>{site.name}</strong>
                    )}
                    {(site.footer.about || site.tagline) && (
                        <p>{site.footer.about || site.tagline}</p>
                    )}
                </div>
                <div>
                    <span>Explore</span>
                    {(site.menus.footer_primary ?? [])
                        .slice(0, 4)
                        .map((link) => (
                            <SmartLink
                                key={link.id}
                                href={link.url}
                                newTab={link.new_tab}
                            >
                                {link.label}
                            </SmartLink>
                        ))}
                </div>
                <div>
                    <span>Contact</span>
                    {site.contact.email && (
                        <a href={`mailto:${site.contact.email}`}>
                            {site.contact.email}
                        </a>
                    )}
                    {(site.contact.phone_secondary || site.contact.phone) && (
                        <a
                            href={`tel:${(site.contact.phone_secondary || site.contact.phone)?.replace(/[^\d+]/g, '')}`}
                        >
                            {site.contact.phone_secondary || site.contact.phone}
                        </a>
                    )}
                    {site.contact.address && <p>{site.contact.address}</p>}
                </div>
            </footer>
            <div className="practice-closing-legal">
                <span>
                    {site.footer.copyright}
                    {site.footer.trade_license &&
                        ` · Trade license ${site.footer.trade_license}`}
                </span>
                <span>
                    {(site.menus.footer_legal ?? []).map((link) => (
                        <SmartLink
                            key={link.id}
                            href={link.url}
                            newTab={link.new_tab}
                        >
                            {link.label}
                        </SmartLink>
                    ))}
                </span>
            </div>
        </section>
    );
}
