import { router } from '@inertiajs/react';
import { SlidersHorizontal } from 'lucide-react';
import type { FormEvent } from 'react';
import { EmptyState, PageHeader } from '@/components/site/page-header';
import { SitePagination } from '@/components/site/pagination';
import { PropertyCard } from '@/components/site/property-card';
import { SiteButton } from '@/components/site/site-button';
import type {
    Labelled,
    Paginated,
    PropertyCard as PropertyCardData,
    SeoData,
} from '@/types';

type Props = {
    heading: string;
    intro: string | null;
    basePath: string;
    lockedFilters: string[];
    filters: Record<string, string | number | null>;
    properties: Paginated<PropertyCardData>;
    options: { types: Labelled[]; locations: Labelled[]; sorts: Labelled[] };
    seo: SeoData;
};

const fieldClass =
    'h-11 w-full rounded-full border border-line bg-paper px-4 text-sm text-ink outline-none transition-colors focus:border-ink';

export default function PropertiesIndex({
    heading,
    intro,
    basePath,
    lockedFilters,
    filters,
    properties,
    options,
    seo,
}: Props) {
    const value = (key: string) => (filters[key] ?? '').toString();

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const params = Object.fromEntries(
            [...new FormData(event.currentTarget).entries()].filter(
                ([, entry]) => entry !== '',
            ),
        ) as Record<string, string>;
        router.get(basePath, params, {
            preserveScroll: true,
            preserveState: true,
        });
    }

    const total = properties.meta?.total ?? 0;

    return (
        <>
            <PageHeader
                title={heading}
                intro={intro}
                breadcrumbs={seo.breadcrumbs}
            >
                <p className="shrink-0 text-sm text-stone" aria-live="polite">
                    {total} {total === 1 ? 'property' : 'properties'}
                </p>
            </PageHeader>

            <section className="container-site py-10 md:py-14">
                <form
                    method="get"
                    action={basePath}
                    onSubmit={submit}
                    className="mb-12 grid gap-3 rounded-md bg-paper p-4 ring-1 ring-line sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]"
                    aria-label="Filter properties"
                >
                    <label className="sr-only" htmlFor="filter-q">
                        Keyword
                    </label>
                    <input
                        id="filter-q"
                        name="q"
                        type="search"
                        defaultValue={value('q')}
                        placeholder="Search by name, address or reference"
                        className={fieldClass}
                    />

                    <label className="sr-only" htmlFor="filter-location">
                        Location
                    </label>
                    <select
                        id="filter-location"
                        name="location"
                        defaultValue={value('location')}
                        className={fieldClass}
                    >
                        <option value="">All locations</option>
                        {options.locations.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    {!lockedFilters.includes('type') ? (
                        <>
                            <label className="sr-only" htmlFor="filter-type">
                                Property type
                            </label>
                            <select
                                id="filter-type"
                                name="type"
                                defaultValue={value('type')}
                                className={fieldClass}
                            >
                                <option value="">All types</option>
                                {options.types.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </>
                    ) : (
                        <span className="hidden lg:block" />
                    )}

                    {!lockedFilters.includes('listing') ? (
                        <>
                            <label className="sr-only" htmlFor="filter-listing">
                                Buy or rent
                            </label>
                            <select
                                id="filter-listing"
                                name="listing"
                                defaultValue={value('listing')}
                                className={fieldClass}
                            >
                                <option value="">Buy or rent</option>
                                <option value="sale">For sale</option>
                                <option value="rent">For rent</option>
                            </select>
                        </>
                    ) : (
                        <>
                            <label className="sr-only" htmlFor="filter-beds">
                                Bedrooms
                            </label>
                            <select
                                id="filter-beds"
                                name="beds"
                                defaultValue={value('beds')}
                                className={fieldClass}
                            >
                                <option value="">Any beds</option>
                                {[1, 2, 3, 4, 5].map((beds) => (
                                    <option key={beds} value={beds}>
                                        {beds}+ beds
                                    </option>
                                ))}
                            </select>
                        </>
                    )}

                    <label className="sr-only" htmlFor="filter-sort">
                        Sort by
                    </label>
                    <select
                        id="filter-sort"
                        name="sort"
                        defaultValue={value('sort') || 'latest'}
                        className={fieldClass}
                    >
                        {options.sorts.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="submit"
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-6 text-xs font-semibold tracking-[0.14em] text-paper uppercase"
                    >
                        <SlidersHorizontal
                            className="size-4"
                            aria-hidden="true"
                        />
                        Apply
                    </button>

                    <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-6">
                        <label className="sr-only" htmlFor="filter-min">
                            Minimum price
                        </label>
                        <input
                            id="filter-min"
                            name="min_price"
                            type="number"
                            min={0}
                            inputMode="numeric"
                            defaultValue={value('min_price')}
                            placeholder="Min price"
                            className={`${fieldClass} max-w-40`}
                        />
                        <span aria-hidden="true" className="text-stone">
                            –
                        </span>
                        <label className="sr-only" htmlFor="filter-max">
                            Maximum price
                        </label>
                        <input
                            id="filter-max"
                            name="max_price"
                            type="number"
                            min={0}
                            inputMode="numeric"
                            defaultValue={value('max_price')}
                            placeholder="Max price"
                            className={`${fieldClass} max-w-40`}
                        />
                    </div>
                </form>

                {properties.data.length > 0 ? (
                    <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
                        {properties.data.map((property) => (
                            <PropertyCard
                                key={property.id}
                                property={property}
                            />
                        ))}
                    </div>
                ) : (
                    <EmptyState
                        title="No properties match your search"
                        body="Try widening your filters or browse all available properties."
                    >
                        <SiteButton href={basePath} variant="outline">
                            Clear filters
                        </SiteButton>
                    </EmptyState>
                )}

                <SitePagination links={properties.links} className="mt-16" />
            </section>
        </>
    );
}
