import { Pentagon, Square, Trash2 } from 'lucide-react';
import type { PointerEvent } from 'react';
import { useRef, useState } from 'react';
import { selectClass } from '@/components/admin/admin-page';
import InputError from '@/components/input-error';
import type { PlanArea } from '@/components/site/sections/floor-plans';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type Point = [number, number];
type Tool = 'select' | 'rectangle' | 'shape';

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
    const board = useRef<SVGSVGElement>(null);

    const at = (event: PointerEvent): Point => {
        const box = board.current!.getBoundingClientRect();

        return [
            clamp((event.clientX - box.left) / box.width),
            clamp((event.clientY - box.top) / box.height),
        ];
    };

    const toText = (points: Point[]) =>
        points.map(([x, y]) => `${x * width},${y * height}`).join(' ');

    const update = (index: number, values: Partial<PlanArea>) =>
        onChange(
            areas.map((area, position) =>
                position === index ? { ...area, ...values } : area,
            ),
        );

    function pick(next: Tool) {
        setTool(next);
        setDraft([]);
        onDrawing(false);
    }

    function add(points: Point[]) {
        onChange([...areas, { label: '', size: null, plan_id: null, points }]);
        setSelected(areas.length);
        pick('select');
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

    const radius = Math.max(width, height) / 130;

    return (
        <div className="grid gap-5 md:col-span-2 xl:grid-cols-[3fr_2fr]">
            <div className="grid content-start gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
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
                        variant={tool === 'shape' ? 'default' : 'outline'}
                        aria-pressed={tool === 'shape'}
                        onClick={() =>
                            pick(tool === 'shape' ? 'select' : 'shape')
                        }
                    >
                        <Pentagon /> Draw shape
                    </Button>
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
                </div>
                <p className="text-xs text-muted-foreground" role="status">
                    {tool === 'rectangle'
                        ? 'Drag across the plan to mark a room.'
                        : tool === 'shape'
                          ? 'Click each corner in order, then choose Finish shape.'
                          : 'Choose an area to name it, or drag its corners to adjust it.'}
                </p>
                <div className="relative overflow-hidden rounded-md border bg-white">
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
                            (tool !== 'select' || corner !== null) &&
                                'touch-none',
                            tool !== 'select' && 'cursor-crosshair',
                        )}
                    >
                        {areas.map((area, index) => (
                            <polygon
                                key={index}
                                points={toText(area.points)}
                                vectorEffect="non-scaling-stroke"
                                onClick={() =>
                                    tool === 'select' && setSelected(index)
                                }
                                className={cn(
                                    'stroke-2',
                                    tool === 'select' && 'cursor-pointer',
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
                <p className="text-sm font-medium">
                    Clickable areas ({areas.length})
                </p>
                {areas.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        None yet. Without areas the plan still shows as a
                        zoomable image.
                    </p>
                )}
                <ul className="grid max-h-[40rem] gap-2 overflow-y-auto pr-1">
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
                                        onClick={() => {
                                            onChange(
                                                areas.filter(
                                                    (_, position) =>
                                                        position !== index,
                                                ),
                                            );
                                            setSelected(null);
                                        }}
                                    >
                                        <Trash2 className="text-destructive" />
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
