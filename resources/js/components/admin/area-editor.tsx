import {
    Combine,
    Loader2,
    Pentagon,
    Sparkles,
    Square,
    Trash2,
    Undo2,
} from 'lucide-react';
import type { PointerEvent } from 'react';
import { useRef, useState } from 'react';
import { selectClass } from '@/components/admin/admin-page';
import InputError from '@/components/input-error';
import type { PlanArea } from '@/components/site/sections/floor-plans';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isCovered, joinRooms } from '@/lib/detect-rooms';
import { findRooms } from '@/lib/find-rooms';
import { readRooms } from '@/lib/read-rooms';
import { cn } from '@/lib/utils';

type Point = [number, number];
type Tool = 'select' | 'rectangle' | 'shape' | 'join';

/** The server stores no more than this (FloorPlanController). */
const MAX_AREAS = 60;
const ROOM_NAMES = [
    'Bed 1',
    'Bed 2',
    'Bed 3',
    'Bed 4',
    'Living',
    'Dining',
    'Drawing',
    'Kitchen',
    'Bath 1',
    'Bath 2',
    'Bath 3',
    'Toilet',
    'Veranda 1',
    'Veranda 2',
    'Veranda 3',
    'Lobby',
    'Stairs',
    'Lift',
    'Parking',
    'Driveway',
    'Guard room',
    'Waiting',
];
const HINTS: Record<Tool, string> = {
    select: 'Choose an area to name it, or drag its corners to adjust it.',
    rectangle: 'Drag across the plan to mark a room.',
    shape: 'Click each corner in order, then choose Finish shape.',
    join: 'Click the area next to it to make the two into one.',
};

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const rectangle = ([ax, ay]: Point, [bx, by]: Point): Point[] => [
    [Math.min(ax, bx), Math.min(ay, by)],
    [Math.max(ax, bx), Math.min(ay, by)],
    [Math.max(ax, bx), Math.max(ay, by)],
    [Math.min(ax, bx), Math.max(ay, by)],
];

/** Draws and labels the clickable areas of a floor plan. */
export function AreaEditor({
    image,
    width,
    height,
    areas,
    onChange,
    plans,
    limits,
    errors,
    onDrawing,
}: {
    image: string;
    width: number;
    height: number;
    areas: PlanArea[];
    onChange: (areas: PlanArea[]) => void;
    plans: { value: number; label: string }[];
    limits: Record<string, number>;
    errors: Record<string, string>;
    /** Told whether a shape has been started but not finished. */
    onDrawing: (drawing: boolean) => void;
}) {
    const [tool, setTool] = useState<Tool>('select');
    const [selected, setSelected] = useState<number | null>(null);
    const [draft, setDraft] = useState<Point[]>([]);
    const [corner, setCorner] = useState<number | null>(null);
    const [finding, setFinding] = useState(false);
    const [note, setNote] = useState('');
    /** The areas as they were before the last step that can be undone. */
    const [before, setBefore] = useState<PlanArea[] | null>(null);
    const board = useRef<SVGSVGElement>(null);
    const list = useRef<HTMLUListElement>(null);
    const unnamed = areas.filter((area) => !area.label.trim()).length;

    const at = (event: PointerEvent): Point => {
        const box = board.current!.getBoundingClientRect();

        return [
            clamp((event.clientX - box.left) / box.width),
            clamp((event.clientY - box.top) / box.height),
        ];
    };

    const toText = (points: Point[]) =>
        points.map(([x, y]) => `${x * width},${y * height}`).join(' ');

    const update = (index: number, values: Partial<PlanArea>) => {
        setBefore(null);
        onChange(
            areas.map((area, position) =>
                position === index ? { ...area, ...values } : area,
            ),
        );
    };

    /** Changes the whole list in a way that Undo can take back. */
    function replace(next: PlanArea[], message = '') {
        setBefore(areas);
        setSelected(null);
        onChange(next);
        pick('select');
        setNote(message);
    }

    function pick(next: Tool) {
        setTool(next);
        setDraft([]);
        setNote('');
        onDrawing(false);
    }

    function add(points: Point[]) {
        setBefore(null);
        onChange([...areas, { label: '', size: null, plan_id: null, points }]);
        setSelected(areas.length);
        pick('select');
    }

    async function find() {
        pick('select');
        setFinding(true);
        setNote('Looking for rooms. This takes a few seconds.');

        try {
            const rooms = await findRooms(image);
            const taken = areas.map((area) => area.points);
            const added = rooms
                .filter((points) => !isCovered(points, taken))
                .slice(0, MAX_AREAS - areas.length);
            const next: PlanArea[] = [
                ...areas,
                ...added.map((points) => ({
                    label: '',
                    size: null,
                    plan_id: null,
                    points,
                })),
            ];
            const named = await readNames(next);

            if (added.length > 0 || named > 0) {
                replace(
                    next,
                    `Added ${count(added.length, 'area')} and read ${count(named, 'name')}. Check every name and size. Click an area to change it.`,
                );
            } else {
                setNote(
                    rooms.length > 0
                        ? 'No new rooms found. Every room found already has an area.'
                        : 'No rooms found in this picture. Draw them with the buttons above.',
                );
            }
        } catch {
            setNote(
                'This picture could not be read. Draw the rooms with the buttons above.',
            );
        } finally {
            setFinding(false);
        }
    }

    /** Fills the empty names and sizes with what is written on the plan. Never changes what was typed. */
    async function readNames(next: PlanArea[]): Promise<number> {
        const empty = next.flatMap((area, index) =>
            area.label.trim() ? [] : [index],
        );

        if (empty.length === 0) {
            return 0;
        }

        setNote('Reading the names of the rooms.');

        try {
            const texts = await readRooms(
                image,
                empty.map((index) => next[index].points),
                (room) =>
                    setNote(
                        `Reading the names: room ${room} of ${empty.length}.`,
                    ),
            );
            texts.forEach(({ label, size }, i) => {
                const area = next[empty[i]];
                next[empty[i]] = { ...area, label, size: area.size || size };
            });

            return texts.filter(({ label }) => label).length;
        } catch {
            // The rooms are still useful. Staff type the names.
            return 0;
        }
    }

    function join(index: number) {
        if (selected === null || selected === index) {
            return;
        }

        const [first, second] = [areas[selected], areas[index]];
        const points = joinRooms(first.points, second.points, width, height);

        if (!points) {
            setNote('These two areas are not next to each other.');

            return;
        }

        const joined = {
            label: first.label || second.label,
            size: first.size || second.size,
            plan_id: first.plan_id ?? second.plan_id,
            points,
        };
        replace(
            areas
                .map((area, position) =>
                    position === selected ? joined : area,
                )
                .filter((_, position) => position !== index),
            'Joined into one area.',
        );
        setSelected(index < selected ? selected - 1 : selected);
    }

    /** Selects an area on the plan and puts the cursor in its name. */
    function choose(index: number, touch: boolean) {
        setSelected(index);
        const row = list.current?.children[index] as HTMLElement | undefined;

        if (row && list.current) {
            list.current.scrollTop = row.offsetTop - list.current.offsetTop;
        }

        // On a phone this would open the keyboard over the plan.
        if (!touch) {
            row?.querySelector('input')?.focus({ preventScroll: true });
        }
    }

    function down(event: PointerEvent) {
        if (tool === 'rectangle') {
            board.current?.setPointerCapture(event.pointerId);
            setDraft([at(event), at(event)]);
        }

        if (tool === 'shape') {
            setDraft([...draft, at(event)]);
            onDrawing(true);
        }
    }

    function move(event: PointerEvent) {
        if (tool === 'rectangle' && draft.length === 2) {
            setDraft([draft[0], at(event)]);
        }

        if (corner !== null && selected !== null) {
            const point = at(event);
            update(selected, {
                points: areas[selected].points.map((old, index) =>
                    index === corner ? point : old,
                ),
            });
        }
    }

    function up() {
        setCorner(null);

        if (tool === 'rectangle' && draft.length === 2) {
            const [[ax, ay], [bx, by]] = draft;

            // A stray click is not an area.
            if (Math.abs(ax - bx) > 0.01 && Math.abs(ay - by) > 0.01) {
                add(rectangle(draft[0], draft[1]));
            } else {
                setDraft([]);
            }
        }
    }

    const drawing = tool === 'rectangle' || tool === 'shape';
    const radius = Math.max(width, height) / 130;

    return (
        <div className="grid gap-5 md:col-span-2 xl:grid-cols-[3fr_2fr]">
            <div className="grid content-start gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
                        disabled={finding || areas.length >= MAX_AREAS}
                        onClick={find}
                    >
                        {finding ? (
                            <Loader2 className="animate-spin" />
                        ) : (
                            <Sparkles />
                        )}{' '}
                        Find rooms
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={finding}
                        variant={tool === 'rectangle' ? 'default' : 'outline'}
                        aria-pressed={tool === 'rectangle'}
                        onClick={() =>
                            pick(tool === 'rectangle' ? 'select' : 'rectangle')
                        }
                    >
                        <Square /> Draw rectangle
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={finding}
                        variant={tool === 'shape' ? 'default' : 'outline'}
                        aria-pressed={tool === 'shape'}
                        onClick={() =>
                            pick(tool === 'shape' ? 'select' : 'shape')
                        }
                    >
                        <Pentagon /> Draw shape
                    </Button>
                    {areas.length > 1 && (
                        <Button
                            type="button"
                            size="sm"
                            variant={tool === 'join' ? 'default' : 'outline'}
                            aria-pressed={tool === 'join'}
                            disabled={finding || selected === null}
                            onClick={() =>
                                pick(tool === 'join' ? 'select' : 'join')
                            }
                        >
                            <Combine /> Join
                        </Button>
                    )}
                </div>
                <div className="flex min-h-8 items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground" role="status">
                        {note || HINTS[tool]}
                    </p>
                    <div className="flex shrink-0 gap-2">
                        {tool === 'shape' && draft.length > 0 && (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => pick('select')}
                            >
                                Cancel shape
                            </Button>
                        )}
                        {tool === 'shape' && draft.length > 2 && (
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => add(draft)}
                            >
                                Finish shape
                            </Button>
                        )}
                        {before && tool !== 'shape' && (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={finding}
                                onClick={() => {
                                    onChange(before);
                                    setBefore(null);
                                    setSelected(null);
                                    pick('select');
                                }}
                            >
                                <Undo2 /> Undo
                            </Button>
                        )}
                    </div>
                </div>
                <div
                    inert={finding}
                    className="relative overflow-hidden rounded-md border bg-white"
                >
                    <img
                        src={image}
                        alt="Floor plan"
                        width={width}
                        height={height}
                        draggable={false}
                        className="w-full select-none"
                    />
                    <svg
                        ref={board}
                        viewBox={`0 0 ${width} ${height}`}
                        onPointerDown={down}
                        onPointerMove={move}
                        onPointerUp={up}
                        onPointerCancel={up}
                        className={cn(
                            'absolute inset-0 h-full w-full',
                            (drawing || corner !== null) && 'touch-none',
                            drawing && 'cursor-crosshair',
                        )}
                    >
                        {areas.map((area, index) => (
                            <polygon
                                key={index}
                                points={toText(area.points)}
                                vectorEffect="non-scaling-stroke"
                                onClick={(event) => {
                                    if (tool === 'join') {
                                        join(index);
                                    } else if (tool === 'select') {
                                        choose(
                                            index,
                                            (
                                                event.nativeEvent as globalThis.PointerEvent
                                            ).pointerType === 'touch',
                                        );
                                    }
                                }}
                                className={cn(
                                    'stroke-2',
                                    !drawing && 'cursor-pointer',
                                    selected === index
                                        ? 'fill-sky-500/35 stroke-sky-700'
                                        : 'fill-amber-500/20 stroke-amber-600',
                                )}
                            />
                        ))}
                        {draft.length > 0 && (
                            <polygon
                                points={toText(
                                    tool === 'rectangle'
                                        ? rectangle(draft[0], draft[1])
                                        : draft,
                                )}
                                vectorEffect="non-scaling-stroke"
                                className="pointer-events-none fill-sky-500/25 stroke-sky-700 stroke-2"
                            />
                        )}
                        {tool === 'shape' &&
                            draft.map(([x, y], index) => (
                                <circle
                                    key={index}
                                    cx={x * width}
                                    cy={y * height}
                                    r={radius}
                                    className="pointer-events-none fill-sky-700"
                                />
                            ))}
                        {tool === 'select' &&
                            selected !== null &&
                            areas[selected]?.points.map(([x, y], index) => (
                                <circle
                                    key={index}
                                    cx={x * width}
                                    cy={y * height}
                                    r={radius}
                                    onPointerDown={(event) => {
                                        board.current?.setPointerCapture(
                                            event.pointerId,
                                        );
                                        setCorner(index);
                                    }}
                                    className="cursor-move touch-none fill-white stroke-sky-700 stroke-[6px]"
                                />
                            ))}
                    </svg>
                </div>
            </div>

            <div className="grid content-start gap-2">
                <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                        Clickable areas ({areas.length})
                    </p>
                    {unnamed > 0 && (
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={finding}
                            onClick={() =>
                                replace(
                                    areas.filter((area) => area.label.trim()),
                                    'Removed the areas without a name.',
                                )
                            }
                        >
                            Remove {unnamed} without a name
                        </Button>
                    )}
                </div>
                <datalist id="room-names">
                    {ROOM_NAMES.map((name) => (
                        <option key={name} value={name} />
                    ))}
                </datalist>
                {areas.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        None yet. Without areas the plan still shows as a
                        zoomable image.
                    </p>
                )}
                <ul
                    ref={list}
                    inert={finding}
                    className="grid max-h-[40rem] gap-2 overflow-y-auto pr-1"
                >
                    {areas.map((area, index) => {
                        const error = Object.entries(errors).find(([key]) =>
                            key.startsWith(`areas.${index}.`),
                        )?.[1];
                        const name = area.label || `area ${index + 1}`;

                        return (
                            <li
                                key={index}
                                onFocus={() => setSelected(index)}
                                className={cn(
                                    'grid gap-2 rounded-md border p-2',
                                    selected === index &&
                                        'border-sky-600 bg-sky-500/10',
                                )}
                            >
                                <div className="flex gap-2">
                                    <Input
                                        value={area.label}
                                        list="room-names"
                                        maxLength={limits['plan.area_label']}
                                        placeholder="Name, e.g. Bed 1"
                                        aria-label={`Name of area ${index + 1}`}
                                        onChange={(event) =>
                                            update(index, {
                                                label: event.target.value,
                                            })
                                        }
                                    />
                                    <Input
                                        value={area.size ?? ''}
                                        maxLength={limits['plan.size']}
                                        placeholder="Size"
                                        aria-label={`Size of ${name}`}
                                        onChange={(event) =>
                                            update(index, {
                                                size:
                                                    event.target.value || null,
                                            })
                                        }
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Remove ${name}`}
                                        onClick={() =>
                                            replace(
                                                areas.filter(
                                                    (_, position) =>
                                                        position !== index,
                                                ),
                                            )
                                        }
                                    >
                                        <Trash2 className="text-destructive-foreground" />
                                    </Button>
                                </div>
                                {plans.length > 0 && (
                                    <select
                                        value={area.plan_id ?? ''}
                                        aria-label={`Plan opened by ${name}`}
                                        className={selectClass}
                                        onChange={(event) =>
                                            update(index, {
                                                plan_id: event.target.value
                                                    ? Number(event.target.value)
                                                    : null,
                                            })
                                        }
                                    >
                                        <option value="">
                                            Does not open another plan
                                        </option>
                                        {plans.map((plan) => (
                                            <option
                                                key={plan.value}
                                                value={plan.value}
                                            >
                                                Opens {plan.label}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                <InputError message={error} />
                            </li>
                        );
                    })}
                </ul>
                <InputError message={errors.areas} />
            </div>
        </div>
    );
}
