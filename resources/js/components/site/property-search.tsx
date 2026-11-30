import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { Labelled } from '@/types';

export type SearchOptions = { types: Labelled[]; locations: Labelled[] };

/**
 * Buy/Rent search. Works as a plain GET form without JavaScript and as an
 * Inertia visit when hydrated.
 */
export function PropertySearch({
    options,
    className,
}: {
    options: SearchOptions;
    className?: string;
}) {
    const [listing, setListing] = useState<'sale' | 'rent'>('sale');
    const action = listing === 'rent' ? '/rent' : '/buy';

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const params = Object.fromEntries(
            [...new FormData(event.currentTarget).entries()].filter(
                ([, value]) => value !== '',
            ),
        );
        router.get(action, params as Record<string, string>);
    }

    const selectClass =
        'h-12 w-full appearance-none rounded-none border-0 border-b border-line bg-transparent pr-8 text-[0.95rem] text-ink outline-none transition-colors focus:border-ink bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23666%27 stroke-width=%272%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E")] bg-[length:12px] bg-[right_0.25rem_center] bg-no-repeat';

    return (
        <div
            className={cn(
                'rounded-md bg-paper p-2 text-ink shadow-[0_30px_80px_-40px_rgb(0_0_0/0.45)]',
                className,
            )}
        >
            <div
                role="tablist"
                aria-label="Listing type"
                className="flex gap-1 p-2"
            >
                {(['sale', 'rent'] as const).map((value) => (
                    <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={listing === value}
                        onClick={() => setListing(value)}
                        className={cn(
                            'rounded-full px-5 py-2 text-xs font-semibold tracking-[0.14em] uppercase transition-colors',
                            listing === value
                                ? 'bg-ink text-paper'
                                : 'text-stone hover:text-ink',
                        )}
                    >
                        {value === 'sale' ? 'Buy' : 'Rent'}
                    </button>
                ))}
            </div>
            <form
                method="get"
                action={action}
                onSubmit={submit}
                className="grid gap-x-6 gap-y-2 px-4 pb-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end"
            >
                <label className="block">
                    <span className="eyebrow text-[0.65rem] text-stone">
                        Location
                    </span>
                    <select
                        name="location"
                        defaultValue=""
                        className={selectClass}
                    >
                        <option value="">Any location</option>
                        {options.locations.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block">
                    <span className="eyebrow text-[0.65rem] text-stone">
                        Property type
                    </span>
                    <select name="type" defaultValue="" className={selectClass}>
                        <option value="">Any type</option>
                        {options.types.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block">
                    <span className="eyebrow text-[0.65rem] text-stone">
                        Max price
                    </span>
                    <input
                        type="number"
                        name="max_price"
                        min={0}
                        inputMode="numeric"
                        placeholder="No limit"
                        className="h-12 w-full rounded-none border-0 border-b border-line bg-transparent text-[0.95rem] text-ink outline-none placeholder:text-stone/70 focus:border-ink"
                    />
                </label>
                <button
                    type="submit"
                    className="mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 text-xs font-semibold tracking-[0.14em] text-paper uppercase transition-colors hover:bg-[color-mix(in_oklab,var(--color-ink)_86%,white)] md:mt-0"
                >
                    <Search className="size-4" aria-hidden="true" />
                    Search
                </button>
            </form>
        </div>
    );
}
