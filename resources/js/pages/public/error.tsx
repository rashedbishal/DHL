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
        <section className="container-site flex min-h-[60svh] flex-col items-start justify-center section-space">
            <p className="practice-reveal font-display text-[clamp(8rem,22vw,20rem)] leading-[0.8] tracking-[-0.07em] text-ivory/80 italic">
                {status}
            </p>
            <h1 className="practice-section-title mt-8 font-display text-ink">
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
