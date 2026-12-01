import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { InquiryForm } from '@/components/site/inquiry-form';

type Options = { onSuccess?: () => void };

const form = vi.hoisted(() => ({
    errors: {} as Record<string, string>,
    processing: false,
    submit: vi.fn(),
}));

// A minimal stand-in for Inertia's useForm: real local state, with errors,
// processing and submission controlled by each test.
vi.mock('@inertiajs/react', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@inertiajs/react')>();

    return {
        ...actual,
        useForm: <T extends Record<string, unknown>>(initial: T) => {
            // eslint-disable-next-line react-hooks/rules-of-hooks
            const [data, setState] = useState(initial);

            return {
                data,
                setData: (key: keyof T, value: unknown) =>
                    setState((current) => ({ ...current, [key]: value })),
                errors: form.errors,
                processing: form.processing,
                submit: (...args: unknown[]) => form.submit(...args),
                reset: () => setState(initial),
            };
        },
    };
});

describe('InquiryForm', () => {
    beforeEach(() => {
        form.errors = {};
        form.processing = false;
        form.submit.mockReset();
    });

    it('asks how we can help on a general enquiry', () => {
        render(<InquiryForm />);

        expect(screen.getByLabelText('Full name')).toBeRequired();
        expect(screen.getByLabelText('Email')).toBeRequired();
        expect(screen.getByLabelText('Phone (optional)')).not.toBeRequired();
        expect(screen.getByLabelText('How can we help?')).toBeInTheDocument();
        expect(screen.queryByLabelText('Preferred date')).toBeNull();
        expect(screen.queryByRole('radio')).toBeNull();
    });

    it('marks the message optional on property enquiries', () => {
        render(<InquiryForm type="property" propertyId={5} />);

        expect(screen.getByLabelText('Message (optional)')).toBeInTheDocument();
    });

    it('adds date and time fields when a viewing is requested', async () => {
        render(<InquiryForm type="property" propertyId={5} allowViewing />);

        expect(
            screen.getByRole('radio', { name: 'Ask a question' }),
        ).toBeChecked();
        expect(screen.queryByLabelText('Preferred date')).toBeNull();

        await userEvent.click(
            screen.getByRole('radio', { name: 'Request a viewing' }),
        );

        expect(screen.getByLabelText('Preferred date')).toBeRequired();
        expect(screen.getByLabelText('Time')).toHaveValue('');
    });

    it('hides the spam trap field from people and assistive technology', () => {
        render(<InquiryForm />);

        const trap = screen.getByLabelText('Website', { selector: 'input' });

        expect(trap).toHaveAttribute('tabindex', '-1');
        expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('submits the entered details to the enquiry endpoint', async () => {
        render(<InquiryForm type="property" propertyId={5} />);

        await userEvent.type(
            screen.getByLabelText('Full name'),
            'Jane Visitor',
        );
        await userEvent.type(
            screen.getByLabelText('Email'),
            'jane@example.com',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Send enquiry' }),
        );

        expect(form.submit).toHaveBeenCalledTimes(1);
        const [route] = form.submit.mock.calls[0] as [
            { url: string; method: string },
        ];
        expect(route).toMatchObject({ url: '/inquiries', method: 'post' });
    });

    it('shows server errors and links them to their fields', () => {
        form.errors = {
            email: 'The email field is required.',
            property_id: 'This property is no longer available.',
        };
        render(<InquiryForm type="property" propertyId={5} />);

        const email = screen.getByLabelText('Email');

        expect(email).toHaveAttribute('aria-invalid', 'true');
        expect(email).toHaveAccessibleDescription(
            'The email field is required.',
        );
        expect(
            screen.getByText('This property is no longer available.'),
        ).toBeInTheDocument();
    });

    it('disables the button while sending', () => {
        form.processing = true;
        render(<InquiryForm />);

        expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled();
    });

    it('thanks the visitor after sending and can start a new message', async () => {
        form.submit.mockImplementation((_route: unknown, options: Options) =>
            options.onSuccess?.(),
        );
        render(<InquiryForm />);

        await userEvent.type(screen.getByLabelText('Full name'), 'Jane');
        await userEvent.click(
            screen.getByRole('button', { name: 'Send enquiry' }),
        );

        expect(screen.getByRole('status')).toHaveTextContent('Thank you.');

        await userEvent.click(
            screen.getByRole('button', { name: 'Send another message' }),
        );

        expect(screen.getByLabelText('Full name')).toHaveValue('');
    });
});
