import { Head } from '@inertiajs/react';
import type { SeoData } from '@/types';

/**
 * Emits all SEO tags. During SSR these are rendered into the document head; the
 * Blade fallback uses the same `head-key`s so client navigation replaces them.
 */
export function Seo({ seo }: { seo: SeoData | null | undefined }) {
    if (!seo) {
        return null;
    }

    return (
        // The title is passed as a prop: Inertia HTML-escapes it during SSR, whereas
        // raw <title> children are serialized unescaped.
        <Head title={seo.title}>
            {seo.description && (
                <meta
                    head-key="description"
                    name="description"
                    content={seo.description}
                />
            )}
            {seo.keywords && (
                <meta
                    head-key="keywords"
                    name="keywords"
                    content={seo.keywords}
                />
            )}
            <meta head-key="robots" name="robots" content={seo.robots} />
            {seo.canonical && (
                <link
                    head-key="canonical"
                    rel="canonical"
                    href={seo.canonical}
                />
            )}
            {Object.entries(seo.og).map(([key, value]) => (
                <meta
                    key={key}
                    head-key={`og:${key}`}
                    property={`og:${key}`}
                    content={value}
                />
            ))}
            <meta
                head-key="twitter:card"
                name="twitter:card"
                content={seo.twitter_card}
            />
            {seo.verification.google && (
                <meta
                    head-key="google-site-verification"
                    name="google-site-verification"
                    content={seo.verification.google}
                />
            )}
            {seo.verification.bing && (
                <meta
                    head-key="msvalidate.01"
                    name="msvalidate.01"
                    content={seo.verification.bing}
                />
            )}
            {seo.json_ld && (
                <script
                    head-key="json-ld"
                    type="application/ld+json"
                    // JSON-LD is encoded server-side with JSON_HEX_TAG, so it cannot close the script element.
                    dangerouslySetInnerHTML={{ __html: seo.json_ld }}
                />
            )}
        </Head>
    );
}
