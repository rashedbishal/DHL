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

    it('asks for the four details, all required', () => {
        render(<InquiryForm />);

        for (const label of [
            'Full name',
            'Email',
            'Phone',
            'How can we help?',
        ]) {
            expect(screen.getByLabelText(label)).toBeRequired();
        }
    });

    it('hides the spam trap field from people and assistive technology', () => {
        render(<InquiryForm />);

        const trap = screen.getByLabelText('Website', { selector: 'input' });

        expect(trap).toHaveAttribute('tabindex', '-1');
        expect(trap.closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('submits the entered details to the enquiry endpoint', async () => {
        render(<InquiryForm />);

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
        expect(route).toMatchObject({ url: '/contact', method: 'post' });
    });

    it('shows server errors and links them to their fields', () => {
        form.errors = {
            email: 'The email field is required.',
        };
        render(<InquiryForm />);

        const email = screen.getByLabelText('Email');

        expect(email).toHaveAttribute('aria-invalid', 'true');
        expect(email).toHaveAccessibleDescription(
            'The email field is required.',
        );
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
