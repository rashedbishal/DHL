import { networkInterfaces } from 'node:os';
import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { defineConfig, lazyPlugins } from 'vite-plus';

// Vitest loads this config like a dev server; the Laravel plugin would
// otherwise refuse to run in CI. Bypass its check only during tests.
if (process.env.VITEST) {
    process.env.LARAVEL_BYPASS_ENV_CHECK ??= '1';
}

const lanHost =
    process.env.VITE_DEV_SERVER_HOST ??
    Object.values(networkInterfaces())
        .flatMap((interfaces) => interfaces ?? [])
        .find(
            ({ address, family, internal }) =>
                family === 'IPv4' && !internal && isPrivateIPv4(address),
        )?.address ??
    'localhost';

function isPrivateIPv4(address: string): boolean {
    return (
        /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(address) ||
        /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(address) ||
        /^192\.168\.\d{1,3}\.\d{1,3}$/.test(address)
    );
}

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            // Tests must not start the font step: on exit it removes the font
            // file that a running `vp dev` needs.
            fonts: process.env.VITEST
                ? []
                : [
                      bunny('Instrument Sans', {
                          weights: [400, 500, 600],
                      }),
                      bunny('Instrument Serif', {
                          weights: [400],
                          styles: ['normal', 'italic'],
                      }),
                  ],
        }),
        inertia(),
        react({ compiler: true }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
        }),
    ]),
    server: {
        host: '0.0.0.0',
        hmr: {
            host: lanHost,
        },
        cors: {
            origin: [
                /^https?:\/\/localhost(:\d+)?$/,
                /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
                /^https?:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/,
                /^https?:\/\/172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}(:\d+)?$/,
                /^https?:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/,
            ],
        },
        watch: {
            ignored: [
                '**/.agents/**',
                '**/.claude/**',
                '**/.cursor/**',
                '**/.junie/**',
                '**/vendor/**',
            ],
        },
    },
    lint: {
        ignorePatterns: [
            'vendor/**',
            'node_modules/**',
            'public/**',
            'bootstrap/ssr/**',
            'tailwind.config.js',
            'resources/js/actions/**',
            'resources/js/components/ui/*',
            'resources/js/routes/**',
            'resources/js/wayfinder/**',
        ],
        options: {
            denyWarnings: true,
            typeAware: true,
        },
    },
    test: {
        environment: 'jsdom',
        include: ['resources/js/**/*.test.{ts,tsx}'],
        setupFiles: ['resources/js/test/setup.ts'],
        passWithNoTests: true,
    },
    fmt: {
        printWidth: 80,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: [
            '.github/**',
            'composer.json',
            'resources/js/components/ui/*',
            'resources/views/mail/*',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/app.css',
        },
    },
});
