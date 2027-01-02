import {
    ChevronRight,
    Download,
    Maximize2,
    Minus,
    Plus,
    X,
} from 'lucide-react';
import type { PointerEvent } from 'react';
import { useRef, useState } from 'react';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export type PlanArea = {
    label: string;
    size: string | null;
    /** Another plan of the same project that this area opens. */
    plan_id: number | null;
    /** Corners as fractions (0 to 1) of the image's width and height. */
    points: [number, number][];
};

export type FloorPlan = {
    id: number;
    title: string;
    unit_type: string | null;
    floor_range: string | null;
    size: string | null;
    bedroom: string | null;
    bathroom: string | null;
    image: string;
    width: number;
    height: number;
    pdf_url: string | null;
    areas: PlanArea[];
};

const ZOOM_MIN = 1;
const ZOOM_MAX = 4;

const areaName = (area: PlanArea) =>
    [area.label, area.size].filter(Boolean).join(', ');

/** The drawing with its clickable areas, zoom buttons and drag to move. */
function PlanViewer({
    plan,
    active,
    onActive,
    onOpenPlan,
    onExpand,
    className,
}: {
    plan: FloorPlan;
    active: number | null;
    onActive: (index: number | null) => void;
    onOpenPlan: (id: number) => void;
    onExpand?: () => void;
    className?: string;
}) {
    const [zoom, setZoom] = useState(ZOOM_MIN);
    const frame = useRef<HTMLDivElement>(null);
    const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

    function changeZoom(next: number) {
        const box = frame.current;
        const value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));

        if (!box || value === zoom) {
            return;
        }

        // Keep the middle of the view in place while the drawing grows.
        const x = (box.scrollLeft + box.clientWidth / 2) / zoom;
        const y = (box.scrollTop + box.clientHeight / 2) / zoom;
        setZoom(value);
        requestAnimationFrame(() => {
            box.scrollLeft = x * value - box.clientWidth / 2;
            box.scrollTop = y * value - box.clientHeight / 2;
        });
    }

    // Touch already scrolls the frame; a mouse needs dragging.
    function move(event: PointerEvent) {
        const box = frame.current;
        const start = drag.current;

        if (!box || !start || event.pointerType !== 'mouse') {
            return;
        }

        if (event.buttons === 0) {
            drag.current = null;

            return;
        }

        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;

        if (start.moved || Math.abs(dx) + Math.abs(dy) > 4) {
            box.scrollLeft -= dx;
            box.scrollTop -= dy;
            drag.current = {
                x: event.clientX,
                y: event.clientY,
                moved: true,
            };
        }
    }

    /** The first press shows an area; pressing it again (or a hovered one) opens its plan. */
    function press(index: number) {
        if (drag.current?.moved) {
            return;
        }

        const target = plan.areas[index].plan_id;

        if (active === index && target !== null) {
            onOpenPlan(target);
        } else {
            onActive(index);
        }
    }

    const button =
        'inline-flex size-11 items-center justify-center rounded-full bg-brand text-white shadow-md hover:bg-[#23266f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:opacity-40';

    return (
        <div className={cn('relative', className)}>
            <div
                ref={frame}
                onPointerDown={(event) => {
                    drag.current = {
                        x: event.clientX,
                        y: event.clientY,
                        moved: false,
                    };
                }}
                onPointerMove={move}
                className={cn(
                    'h-full w-full overflow-auto overscroll-contain rounded-md bg-white ring-1 ring-line',
                    zoom > 1 && 'cursor-grab active:cursor-grabbing',
                )}
            >
                <div
                    className="flex min-h-full"
                    style={{ width: `${zoom * 100}%` }}
                >
                    <div
                        className="relative m-auto w-full"
                        style={{
                            aspectRatio: `${plan.width} / ${plan.height}`,
                            maxWidth: `calc(var(--plan-height) * ${(plan.width / plan.height) * zoom})`,
                        }}
                    >
                        <img
                            src={plan.image}
                            alt={`${plan.title} drawing`}
                            width={plan.width}
                            height={plan.height}
                            loading="lazy"
                            draggable={false}
                            className="absolute inset-0 h-full w-full select-none"
                        />
                        <svg
                            viewBox={`0 0 ${plan.width} ${plan.height}`}
                            className="absolute inset-0 h-full w-full"
                            role="group"
                            aria-label={`Areas of ${plan.title}`}
                        >
                            {plan.areas.map((area, index) => (
                                <polygon
                                    key={index}
                                    points={area.points
                                        .map(
                                            ([x, y]) =>
                                                `${x * plan.width},${y * plan.height}`,
                                        )
                                        .join(' ')}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={areaName(area)}
                                    aria-pressed={active === index}
                                    vectorEffect="non-scaling-stroke"
                                    onPointerEnter={(event) =>
                                        event.pointerType === 'mouse' &&
                                        !drag.current?.moved &&
                                        onActive(index)
                                    }
                                    onClick={() => press(index)}
                                    onKeyDown={(event) => {
                                        if (
                                            event.key === 'Enter' ||
                                            event.key === ' '
                                        ) {
                                            event.preventDefault();
                                            drag.current = null;
                                            press(index);
                                        }
                                    }}
                                    className={cn(
                                        'cursor-pointer stroke-2 transition-[fill,stroke] duration-200 outline-none focus-visible:stroke-black focus-visible:stroke-[4px]',
                                        active === index
                                            ? 'fill-amber-400/45 stroke-amber-700'
                                            : 'fill-transparent stroke-transparent',
                                    )}
                                />
                            ))}
                        </svg>
                    </div>
                </div>
            </div>
            {/* On the left where the plan is full width: the chat buttons float at the right. */}
            <div className="absolute bottom-3 left-3 flex gap-2 lg:right-3 lg:left-auto">
                <button
                    type="button"
                    className={button}
                    aria-label="Zoom out"
                    disabled={zoom === ZOOM_MIN}
                    onClick={() => changeZoom(zoom - 0.5)}
                >
                    <Minus className="size-5" />
                </button>
                <button
                    type="button"
                    className={button}
                    aria-label="Zoom in"
                    disabled={zoom === ZOOM_MAX}
                    onClick={() => changeZoom(zoom + 0.5)}
                >
                    <Plus className="size-5" />
                </button>
                {onExpand && (
                    <button
                        type="button"
                        className={button}
                        aria-label="View full screen"
                        onClick={onExpand}
                    >
                        <Maximize2 className="size-5" />
                    </button>
                )}
            </div>
        </div>
    );
}

export function FloorPlans({ plans }: { plans: FloorPlan[] }) {
    const [openId, setOpenId] = useState(plans[0]?.id);
    const [active, setActive] = useState<number | null>(null);
    const [expanded, setExpanded] = useState(false);
    const plan = plans.find(({ id }) => id === openId) ?? plans[0];

    if (!plan) {
        return null;
    }

    function open(id: number) {
        setOpenId(id);
        setActive(null);
    }

    const facts = [
        ['Unit type', plan.unit_type],
        ['Floors', plan.floor_range],
        ['Size', plan.size],
        ['Bedrooms', plan.bedroom],
        ['Bathrooms', plan.bathroom],
    ].filter(([, value]) => value);

    const viewer = {
        plan,
        active,
        onActive: setActive,
        onOpenPlan: open,
    };

    return (
        <div>
            {plans.length > 1 && (
                <div
                    role="group"
                    aria-label="Choose a floor plan"
                    className="mb-6 flex flex-wrap gap-2"
                >
                    {plans.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={item.id === plan.id}
                            onClick={() => open(item.id)}
                            className={cn(
                                'min-h-11 rounded-full px-5 text-sm ring-1 ring-line transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass',
                                item.id === plan.id
                                    ? 'bg-ink text-night'
                                    : 'text-ink hover:bg-band',
                            )}
                        >
                            {item.title}
                        </button>
                    ))}
                </div>
            )}

            <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
                <PlanViewer
                    key={plan.id}
                    {...viewer}
                    onExpand={() => setExpanded(true)}
                    className="h-[70vh] max-h-[48rem] min-h-80 [--plan-height:min(70vh,48rem)]"
                />

                <div className="min-w-0">
                    <h3 className="font-display text-3xl text-ink">
                        {plan.title}
                    </h3>
                    {facts.length > 0 && (
                        <dl className="mt-4">
                            {facts.map(([label, value]) => (
                                <div
                                    key={label}
                                    className="flex justify-between gap-6 border-t border-line py-2.5"
                                >
                                    <dt className="text-stone">{label}</dt>
                                    <dd className="text-right text-ink">
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    {plan.areas.length > 0 && (
                        <ul className="mt-6">
                            {plan.areas.map((area, index) => {
                                const linked = area.plan_id;

                                return (
                                    <li key={index}>
                                        <button
                                            type="button"
                                            onPointerEnter={(event) =>
                                                event.pointerType === 'mouse' &&
                                                setActive(index)
                                            }
                                            onClick={() =>
                                                linked !== null
                                                    ? open(linked)
                                                    : setActive(index)
                                            }
                                            className={cn(
                                                'flex min-h-11 w-full items-center justify-between gap-4 rounded px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-brass',
                                                active === index
                                                    ? 'bg-brass/25'
                                                    : 'hover:bg-band',
                                            )}
                                        >
                                            <span className="text-ink">
                                                {area.label}
                                            </span>
                                            <span className="flex items-center gap-2 text-sm text-stone">
                                                {area.size}
                                                {linked !== null && (
                                                    <>
                                                        <span>View plan</span>
                                                        <ChevronRight
                                                            className="size-4"
                                                            aria-hidden="true"
                                                        />
                                                    </>
                                                )}
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    {plan.pdf_url && (
                        <a
                            href={plan.pdf_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-6 inline-flex min-h-11 items-center gap-2 text-ink underline underline-offset-4"
                        >
                            <Download className="size-4" aria-hidden="true" />
                            Download PDF
                        </a>
                    )}
                </div>
            </div>

            <Dialog open={expanded} onOpenChange={setExpanded}>
                <DialogContent
                    aria-describedby={undefined}
                    className="theme-dark flex h-[96vh] max-w-[96vw] flex-col border-none bg-night p-4 sm:max-w-[96vw] [&>button]:hidden"
                >
                    <div className="flex items-center justify-between gap-4 text-ivory">
                        <DialogTitle>{plan.title}</DialogTitle>
                        <p
                            aria-live="polite"
                            className="ml-auto text-sm text-ivory/80"
                        >
                            {active !== null && plan.areas[active]
                                ? areaName(plan.areas[active])
                                : ''}
                        </p>
                        <DialogClose
                            className="inline-flex size-11 items-center justify-center rounded-full bg-ivory/10 hover:bg-ivory/20"
                            aria-label="Close full screen"
                        >
                            <X className="size-5" />
                        </DialogClose>
                    </div>
                    <PlanViewer
                        key={plan.id}
                        {...viewer}
                        className="min-h-0 flex-1 [--plan-height:calc(96vh-6.5rem)]"
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}
