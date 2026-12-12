import { usePage } from '@inertiajs/react';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SmartLink } from './smart-link';

const SEEN = 'popup_shown_session';

/** The image pop-up set in the CMS, shown once per browser session. */
export function PromoPopup() {
    const { popup } = usePage().props;
    const [open, setOpen] = useState(false);
    const image = popup?.image;

    useEffect(() => {
        if (image && !sessionStorage.getItem(SEEN)) {
            sessionStorage.setItem(SEEN, 'true');
            setOpen(true);
        }
    }, [image]);

    if (!open || !popup) {
        return null;
    }

    const picture = (
        <img src={popup.image} alt="Announcement" className="block w-full" />
    );

    return (
        <aside
            aria-label="Announcement"
            className="fixed top-1/2 left-1/2 z-50 w-72 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-md bg-band shadow-2xl ring-1 ring-line sm:w-80 md:top-auto md:bottom-4 md:left-4 md:w-96 md:translate-x-0 md:translate-y-0"
        >
            <button
                type="button"
                aria-label="Close announcement"
                onClick={() => setOpen(false)}
                className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-night/70 text-ivory"
            >
                <X className="size-4" />
            </button>
            {popup.link ? (
                <SmartLink href={popup.link}>{picture}</SmartLink>
            ) : (
                picture
            )}
        </aside>
    );
}
