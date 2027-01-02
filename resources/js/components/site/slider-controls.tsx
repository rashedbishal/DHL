import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import type { useSlider } from '@/hooks/use-slider';
import { cn } from '@/lib/utils';

const button =
    'inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-ivory/40 transition-colors hover:bg-ivory hover:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory disabled:pointer-events-none disabled:opacity-35';

export function PauseButton({
    slider,
    what,
    className,
}: {
    slider: ReturnType<typeof useSlider>;
    what: string;
    className?: string;
}) {
    if (slider.still) return null;

    const Icon = slider.paused ? Play : Pause;

    return (
        <button
            type="button"
            className={cn(button, className)}
            aria-label={`${slider.paused ? 'Play' : 'Pause'} ${what}`}
            onClick={slider.toggle}
        >
            <Icon className="size-4" aria-hidden="true" />
        </button>
    );
}

/** "2 of 5", pause, and the arrows, for a visitor who does not swipe. */
export function SliderControls({
    slider,
    what,
    count,
    className,
}: {
    slider: ReturnType<typeof useSlider>;
    /** What slides, in the plural: "projects". */
    what: string;
    count: number;
    className?: string;
}) {
    return (
        <div className={cn('flex items-center justify-end gap-3', className)}>
            <span className="mr-2 text-sm text-ivory/70 tabular-nums">
                {(slider.index % count) + 1} of {count}
            </span>
            <PauseButton slider={slider} what={what} />
            <button
                type="button"
                className={button}
                aria-label={`Previous ${what}`}
                onClick={() => slider.swiper?.slidePrev()}
            >
                <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <button
                type="button"
                className={button}
                aria-label={`Next ${what}`}
                onClick={() => slider.swiper?.slideNext()}
            >
                <ArrowRight className="size-5" aria-hidden="true" />
            </button>
        </div>
    );
}
