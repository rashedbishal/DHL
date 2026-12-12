import { router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { SectionIntro } from '@/components/site/rich-heading';

export type ProjectSearchData = {
    locations: { id: number; name: string }[];
    types: { key: string; name: string }[];
    stats: { value: string; label: string }[];
};

const selectClass =
    'h-12 w-full rounded-none border-0 border-b border-line bg-transparent text-[0.95rem] text-ink outline-none focus:border-ink';

/** Home search: the type chooses the list, the location filters it. */
export function ProjectSearch({ search }: { search: ProjectSearchData }) {
    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const type = (form.get('type') as string | null) ?? '';
        const location = (form.get('location') as string | null) ?? '';

        router.get(
            type ? `/${type}` : '/properties',
            location ? { location } : {},
        );
    }

    return (
        <section className="bg-sand py-20 md:py-24" data-reveal>
            <div className="container-site">
                <SectionIntro
                    heading="Find your perfect property"
                    subheading="Search our projects by location and status."
                    className="mb-10"
                />
                <form
                    onSubmit={submit}
                    className="grid gap-6 rounded-md bg-paper p-6 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.45)] md:grid-cols-[1fr_1fr_auto] md:items-end"
                >
                    <label className="block">
                        <span className="eyebrow text-[0.65rem] text-stone">
                            Location
                        </span>
                        <select name="location" className={selectClass}>
                            <option value="">Any location</option>
                            {search.locations.map((location) => (
                                <option key={location.id} value={location.id}>
                                    {location.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="block">
                        <span className="eyebrow text-[0.65rem] text-stone">
                            Project type
                        </span>
                        <select name="type" className={selectClass}>
                            <option value="">Any type</option>
                            {search.types.map((type) => (
                                <option key={type.key} value={type.key}>
                                    {type.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <button
                        type="submit"
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-7 text-xs font-semibold tracking-[0.14em] text-paper uppercase"
                    >
                        <Search className="size-4" aria-hidden="true" />
                        Search
                    </button>
                </form>
                {search.stats.length > 0 && (
                    <dl className="mt-12 grid grid-cols-2 gap-8 md:grid-cols-4">
                        {search.stats.map((stat) => (
                            <div key={stat.label} className="flex flex-col">
                                <dt className="order-2 mt-1 text-sm text-stone">
                                    {stat.label}
                                </dt>
                                <dd className="font-display text-4xl text-ink">
                                    {stat.value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
            </div>
        </section>
    );
}
