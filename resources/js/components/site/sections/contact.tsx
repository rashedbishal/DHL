import { usePage } from '@inertiajs/react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { SocialIcon } from '@/components/site/brand-icons';
import { InquiryForm } from '@/components/site/inquiry-form';
import { Label } from '@/components/site/practice-ui';
import { RichHeading } from '@/components/site/rich-heading';
import type { SectionProps } from './types';

type Data = {
    eyebrow: string | null;
    heading: string | null;
    body: string | null;
    show_form: boolean;
    show_details: boolean;
    map_embed_url: string | null;
};

export function ContactSection({ data, headingAs }: SectionProps<Data>) {
    const { site } = usePage().props;
    const { contact } = site;

    const details = [
        contact.address && {
            icon: MapPin,
            label: 'Office',
            value: [contact.address, contact.city, contact.country]
                .filter(Boolean)
                .join(', '),
            href: null,
        },
        contact.phone && {
            icon: Phone,
            label: 'Phone',
            value: contact.phone,
            href: `tel:${contact.phone.replace(/[^\d+]/g, '')}`,
        },
        contact.email && {
            icon: Mail,
            label: 'Email',
            value: contact.email,
            href: `mailto:${contact.email}`,
        },
        contact.hours && {
            icon: Clock,
            label: 'Hours',
            value: contact.hours,
            href: null,
        },
    ].filter(Boolean) as {
        icon: typeof Phone;
        label: string;
        value: string;
        href: string | null;
    }[];

    return (
        <section className="py-20 md:py-28">
            {data.eyebrow && (
                <div className="container-site">
                    <Label number="01" className="mb-12 md:mb-20">
                        {data.eyebrow}
                    </Label>
                </div>
            )}
            <div className="container-site grid gap-16 lg:grid-cols-12">
                <div className="practice-reveal lg:col-span-5">
                    <RichHeading
                        as={headingAs}
                        text={data.heading}
                        className="practice-section-title text-ink"
                    />
                    {data.body && (
                        <p className="mt-6 text-lg leading-relaxed text-stone">
                            {data.body}
                        </p>
                    )}

                    {data.show_details && details.length > 0 && (
                        <dl className="mt-12 flex flex-col gap-7">
                            {details.map(
                                ({ icon: Icon, label, value, href }) => (
                                    <div key={label} className="flex gap-4">
                                        <Icon
                                            className="mt-1 size-5 shrink-0 text-brass"
                                            aria-hidden="true"
                                            strokeWidth={1.4}
                                        />
                                        <div>
                                            <dt className="eyebrow text-[0.65rem] text-stone">
                                                {label}
                                            </dt>
                                            <dd className="mt-1 text-ink">
                                                {href ? (
                                                    <a
                                                        href={href}
                                                        className="hover:underline"
                                                    >
                                                        {value}
                                                    </a>
                                                ) : (
                                                    <span className="whitespace-pre-line">
                                                        {value}
                                                    </span>
                                                )}
                                            </dd>
                                        </div>
                                    </div>
                                ),
                            )}
                        </dl>
                    )}

                    {data.show_details && site.social.length > 0 && (
                        <ul className="mt-10 flex gap-2">
                            {site.social.map((link) => (
                                <li key={link.url}>
                                    <a
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={link.label}
                                        className="inline-flex size-10 items-center justify-center rounded-full border border-line text-ink hover:border-ink"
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

                {data.show_form && (
                    <div className="practice-reveal rounded-md bg-band p-8 ring-1 ring-line md:p-12 lg:col-span-7">
                        <InquiryForm />
                    </div>
                )}
            </div>

            {data.map_embed_url && (
                <div className="container-site mt-20">
                    <iframe
                        src={data.map_embed_url}
                        title={`Map showing the location of ${site.name}`}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        className="aspect-[16/7] min-h-80 w-full rounded-md border-0 grayscale-[40%]"
                    />
                </div>
            )}
        </section>
    );
}
