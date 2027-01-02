import { Head, useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { AdminPage } from '@/components/admin/admin-page';
import { Field, FormSection } from '@/components/admin/field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { shrinkImage } from '@/lib/shrink-image';
import settings from '@/routes/admin/settings';

type Logo = 'logo' | 'logo_inverse';

type Props = {
    values: Record<string, string>;
    logos: Record<Logo, string | null>;
    email: string;
    limits: Record<string, number>;
};

/** [field, label, limit key, hint] */
type Row = [string, string, string, string?];

const SECTIONS: { title: string; description?: string; rows: Row[] }[] = [
    {
        title: 'Contact details',
        rows: [
            ['header_phone', 'Header phone number', 'settings.phone'],
            ['footer_phone', 'Footer phone number', 'settings.phone'],
            ['footer_email', 'Footer email address', 'settings.email'],
            [
                'enquiry_email',
                'Enquiry email address',
                'settings.email',
                'New enquiries are sent here. Leave empty to send nothing.',
            ],
            ['office_address', 'Office address', 'settings.office'],
            ['office_hours', 'Opening hours', 'settings.office'],
        ],
    },
    {
        title: 'Chat links',
        rows: [
            [
                'whatsapp_number',
                'WhatsApp number',
                'settings.phone',
                'Include the country code.',
            ],
            [
                'messenger_link',
                'Messenger page ID or link',
                'settings.messenger_link',
                'A Facebook page username, or a full link.',
            ],
        ],
    },
    {
        title: 'Social links',
        description: 'Only filled links are shown.',
        rows: [
            ['facebook_url', 'Facebook', 'settings.social_link'],
            ['instagram_url', 'Instagram', 'settings.social_link'],
            ['linkedin_url', 'LinkedIn', 'settings.social_link'],
            ['youtube_url', 'YouTube', 'settings.social_link'],
            ['x_url', 'X', 'settings.social_link'],
        ],
    },
    {
        title: 'Footer',
        rows: [
            [
                'trade_license_number',
                'Trade license number',
                'settings.trade_license',
            ],
            [
                'copyright_text',
                'Copyright line',
                'settings.office',
                '{year} is replaced with the current year.',
            ],
        ],
    },
];

const LOGOS: [Logo, string][] = [
    ['logo', 'Logo (for light backgrounds)'],
    ['logo_inverse', 'Logo (for dark backgrounds)'],
];

function SiteForm({ values, logos, limits }: Omit<Props, 'email'>) {
    const form = useForm<Record<string, string | boolean | File | null>>({
        ...values,
        logo_file: null,
        logo_inverse_file: null,
        logo_remove: false,
        logo_inverse_remove: false,
    });
    const data = form.data as unknown as Record<string, string>;
    const errors = form.errors as Record<string, string>;
    // Changing the key empties the file inputs, which React cannot do by value.
    const [uploads, setUploads] = useState(0);

    function submit(event: FormEvent) {
        event.preventDefault();
        form.transform((current) => ({ ...current, _method: 'put' }));
        form.post(settings.update().url, {
            forceFormData: true,
            preserveScroll: true,
            // Without this the chosen files would be uploaded again on the next save.
            onSuccess: () => {
                form.setData((current) => ({
                    ...current,
                    logo_file: null,
                    logo_inverse_file: null,
                    logo_remove: false,
                    logo_inverse_remove: false,
                }));
                setUploads((count) => count + 1);
            },
        });
    }

    return (
        <form onSubmit={submit} className="grid gap-6" noValidate>
            {SECTIONS.map((section) => (
                <FormSection
                    key={section.title}
                    title={section.title}
                    description={section.description}
                >
                    {section.rows.map(([key, label, limit, help]) => (
                        <Field
                            key={key}
                            id={key}
                            label={label}
                            help={help}
                            value={data[key]}
                            max={limits[limit]}
                            error={errors[key]}
                        >
                            <Input
                                id={key}
                                value={data[key]}
                                maxLength={limits[limit]}
                                onChange={(event) =>
                                    form.setData(key, event.target.value)
                                }
                            />
                        </Field>
                    ))}
                    {section.title === 'Footer' && (
                        <Field
                            id="footer_about"
                            label="Footer text"
                            value={data.footer_about}
                            max={limits['settings.footer_about']}
                            error={errors.footer_about}
                            className="md:col-span-2"
                        >
                            <Textarea
                                id="footer_about"
                                rows={3}
                                value={data.footer_about}
                                maxLength={limits['settings.footer_about']}
                                onChange={(event) =>
                                    form.setData(
                                        'footer_about',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                    )}
                </FormSection>
            ))}

            <FormSection title="Logos">
                {LOGOS.map(([key, label]) => (
                    <div key={key} className="grid content-start gap-2">
                        <label
                            htmlFor={`${key}_file`}
                            className="text-sm font-medium"
                        >
                            {label}
                        </label>
                        {logos[key] && (
                            <img
                                src={logos[key]}
                                alt=""
                                className={`h-16 w-fit max-w-full rounded-md border p-2 ${key === 'logo_inverse' ? 'bg-neutral-800' : 'bg-white'}`}
                            />
                        )}
                        <Input
                            key={uploads}
                            id={`${key}_file`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={async (event) => {
                                const file = event.target.files?.[0] ?? null;
                                form.setData(`${key}_file`, file);

                                if (file) {
                                    const small = await shrinkImage(file);
                                    form.setData(`${key}_file`, small);
                                }
                            }}
                        />
                        {logos[key] && (
                            <label className="flex items-center gap-2 text-sm">
                                <Checkbox
                                    checked={Boolean(
                                        form.data[`${key}_remove`],
                                    )}
                                    onCheckedChange={(checked) =>
                                        form.setData(
                                            `${key}_remove`,
                                            checked === true,
                                        )
                                    }
                                />
                                Remove
                            </label>
                        )}
                        <InputError message={errors[`${key}_file`]} />
                    </div>
                ))}
            </FormSection>

            <div>
                <Button type="submit" disabled={form.processing}>
                    {form.processing && <Loader2 className="animate-spin" />}
                    Save settings
                </Button>
            </div>
        </form>
    );
}

function CredentialsForm({ email }: { email: string }) {
    const form = useForm({
        current_password: '',
        email,
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.put(settings.credentials().url, {
            preserveScroll: true,
            onSuccess: () =>
                form.reset(
                    'current_password',
                    'password',
                    'password_confirmation',
                ),
        });
    }

    const input = (
        key: keyof typeof form.data,
        label: string,
        type: string,
        autoComplete: string,
        help?: string,
    ) => (
        <Field id={key} label={label} help={help} error={form.errors[key]}>
            <Input
                id={key}
                type={type}
                autoComplete={autoComplete}
                value={form.data[key]}
                onChange={(event) => form.setData(key, event.target.value)}
            />
        </Field>
    );

    return (
        <form onSubmit={submit} className="grid gap-4" noValidate>
            <FormSection
                title="Login email and password"
                description="Your current password is needed to confirm any change."
            >
                {input('email', 'Login email', 'email', 'email')}
                {input(
                    'current_password',
                    'Current password',
                    'password',
                    'current-password',
                )}
                {input(
                    'password',
                    'New password',
                    'password',
                    'new-password',
                    'Leave blank to keep the current one. At least 12 characters with upper and lower case letters, numbers and symbols.',
                )}
                {input(
                    'password_confirmation',
                    'Confirm new password',
                    'password',
                    'new-password',
                )}
            </FormSection>
            <div>
                <Button type="submit" disabled={form.processing}>
                    {form.processing && <Loader2 className="animate-spin" />}
                    Update login details
                </Button>
            </div>
        </form>
    );
}

export default function Settings({ email, ...site }: Props) {
    return (
        <AdminPage
            title="Website settings"
            description="Contact details, chat links and branding shown across the website."
        >
            <Head title="Website settings" />
            <SiteForm {...site} />
            <CredentialsForm email={email} />
        </AdminPage>
    );
}

Settings.layout = {
    breadcrumbs: [{ title: 'Website settings', href: settings.edit() }],
};
