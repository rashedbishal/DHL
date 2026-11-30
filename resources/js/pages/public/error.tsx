import { SiteButton } from '@/components/site/site-button';

const messages: Record<number, { title: string; body: string }> = {
    403: {
        title: 'Access denied',
        body: 'You do not have permission to view this page.',
    },
    404: {
        title: 'Page not found',
        body: 'The page you are looking for may have moved or no longer exists.',
    },
    429: {
        title: 'Too many requests',
        body: 'Please wait a moment and try again.',
    },
    500: {
        title: 'Something went wrong',
        body: 'An unexpected error occurred. Please try again shortly.',
    },
    503: {
        title: 'Back soon',
        body: 'We are making improvements and will be back shortly.',
    },
};

export default function ErrorPage({ status }: { status: number }) {
    const message = messages[status] ?? messages[500];

    return (
        <section className="container-site flex min-h-[70vh] flex-col items-start justify-center py-24">
            <p className="font-display text-[7rem] leading-none text-brass/80 italic md:text-[10rem]">
                {status}
            </p>
            <h1 className="mt-4 font-display text-5xl text-ink md:text-6xl">
                {message.title}
            </h1>
            <p className="mt-5 max-w-lg text-lg text-stone">{message.body}</p>
            <div className="mt-10 flex flex-wrap gap-3">
                <SiteButton href="/">Go to homepage</SiteButton>
                <SiteButton href="/properties" variant="outline">
                    Browse properties
                </SiteButton>
            </div>
        </section>
    );
}
