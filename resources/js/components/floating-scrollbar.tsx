import { useEffect, useRef } from 'react';

/** The shortest the handle gets on a very long page. */
const SHORTEST = 48;

/**
 * The page's scrollbar: only a handle that floats over the page, with no strip
 * of its own. The page still scrolls by itself, so the wheel, the keyboard and
 * assistive technology work as usual. Touch screens keep their own scrollbar,
 * which already floats.
 */
export function FloatingScrollbar() {
    const handle = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const thumb = handle.current;
        const page = document.documentElement;
        if (!thumb || window.matchMedia('(pointer: coarse)').matches) return;

        let timer = 0;
        let grabbedAt: number | null = null;
        const room = () => page.scrollHeight - window.innerHeight;
        const length = () =>
            Math.max(SHORTEST, window.innerHeight ** 2 / page.scrollHeight);

        const draw = () => {
            const scrollable = room() > 1;
            thumb.hidden = !scrollable;
            if (!scrollable) return;
            const size = length();
            const top = (window.scrollY / room()) * (window.innerHeight - size);
            thumb.style.height = `${size}px`;
            thumb.style.transform = `translateY(${top}px)`;
        };
        const onScroll = () => {
            draw();
            thumb.dataset.active = '';
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                if (grabbedAt === null) delete thumb.dataset.active;
            }, 900);
        };
        const onDown = (event: PointerEvent) => {
            if (event.button !== 0) return;
            event.preventDefault();
            grabbedAt = event.clientY - thumb.getBoundingClientRect().top;
            thumb.setPointerCapture(event.pointerId);
            thumb.dataset.active = '';
        };
        const onMove = (event: PointerEvent) => {
            if (grabbedAt === null) return;
            const travel = window.innerHeight - length();
            window.scrollTo({
                top: ((event.clientY - grabbedAt) / travel) * room(),
                behavior: 'instant',
            });
        };
        const onUp = () => {
            grabbedAt = null;
            onScroll();
        };

        page.classList.add('has-floating-scrollbar');
        draw();
        const observer = new ResizeObserver(draw);
        observer.observe(document.body);
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', draw);
        thumb.addEventListener('pointerdown', onDown);
        thumb.addEventListener('pointermove', onMove);
        thumb.addEventListener('pointerup', onUp);
        thumb.addEventListener('pointercancel', onUp);

        return () => {
            page.classList.remove('has-floating-scrollbar');
            window.clearTimeout(timer);
            observer.disconnect();
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', draw);
            thumb.removeEventListener('pointerdown', onDown);
            thumb.removeEventListener('pointermove', onMove);
            thumb.removeEventListener('pointerup', onUp);
            thumb.removeEventListener('pointercancel', onUp);
        };
    }, []);

    return (
        <div
            ref={handle}
            hidden
            className="floating-scrollbar"
            aria-hidden="true"
        />
    );
}
