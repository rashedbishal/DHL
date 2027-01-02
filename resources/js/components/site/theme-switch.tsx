import { Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';

/**
 * Light or dark. Until a visitor presses it, the site follows their device.
 * Both icons are in the page and CSS shows one, so the server and the browser
 * always agree on the markup.
 */
export function ThemeSwitch() {
    const { updateAppearance } = useAppearance();

    return (
        <button
            type="button"
            aria-label="Switch between light and dark"
            title="Light or dark"
            onClick={() =>
                updateAppearance(
                    document.documentElement.classList.contains('dark')
                        ? 'light'
                        : 'dark',
                )
            }
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-band focus-visible:outline-2 focus-visible:outline-brass"
        >
            <Moon
                className="size-5 dark:hidden"
                strokeWidth={1.5}
                aria-hidden="true"
            />
            <Sun
                className="hidden size-5 dark:block"
                strokeWidth={1.5}
                aria-hidden="true"
            />
        </button>
    );
}
