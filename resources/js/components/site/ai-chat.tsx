import { usePage } from '@inertiajs/react';
import { MessageCircle, Send, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

type Message = { from: 'user' | 'bot'; text: string };

const SUGGESTIONS = [
    'What properties are available?',
    'Tell me about your projects',
    'How can I schedule a visit?',
];

const UNAVAILABLE =
    'I apologize, but I am having trouble connecting right now. Please try again in a moment or contact us directly.';

/** Laravel's CSRF token, as it is set in the cookie. */
const csrfToken = () =>
    decodeURIComponent(
        document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1] ?? '',
    );

/** AI chat, shown only when the server has a key for it. */
export function AiChat() {
    const { chat, site } = usePage().props;
    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');
    const [busy, setBusy] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const end = useRef<HTMLDivElement>(null);

    useEffect(() => {
        end.current?.scrollIntoView?.({ behavior: 'smooth' });
    }, [messages, busy]);

    if (!chat?.enabled) {
        return null;
    }

    async function send(text: string) {
        const message = text.trim();

        if (!message || busy) {
            return;
        }

        setMessages((all) => [...all, { from: 'user', text: message }]);
        setInput('');
        setBusy(true);
        let reply = UNAVAILABLE;

        try {
            const response = await fetch('/chatbot', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': csrfToken(),
                },
                body: JSON.stringify({ message }),
            });

            if (response.ok) {
                reply = ((await response.json()) as { reply: string }).reply;
            }
        } catch {
            // The fallback reply covers network failures.
        }

        setMessages((all) => [...all, { from: 'bot', text: reply }]);
        setBusy(false);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        void send(input);
    }

    return (
        <div className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(1.25rem,env(safe-area-inset-left))] z-30">
            {open && (
                <section
                    aria-label="Chat with our assistant"
                    className="mb-3 flex h-[28rem] max-h-[70vh] w-[min(22rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-md bg-paper text-ink shadow-2xl ring-1 ring-line"
                >
                    <header className="flex items-center justify-between bg-ink px-4 py-3 text-paper">
                        <p className="font-display text-lg">
                            {site.name} assistant
                        </p>
                        <button
                            type="button"
                            aria-label="Close chat"
                            onClick={() => setOpen(false)}
                        >
                            <X className="size-5" />
                        </button>
                    </header>
                    <div
                        className="flex-1 space-y-3 overflow-y-auto p-4 text-sm"
                        aria-live="polite"
                    >
                        <p className="rounded-md bg-sand p-3">
                            Hi! I am the {site.name} AI assistant. I can help
                            with property enquiries, project details, or any
                            question about our services.
                        </p>
                        {messages.length === 0 &&
                            SUGGESTIONS.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => void send(suggestion)}
                                    className="block rounded-full border border-line px-4 py-2 text-left text-xs hover:border-ink"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        {messages.map((message, index) => (
                            <p
                                key={index}
                                className={cn(
                                    'w-fit max-w-[85%] rounded-md p-3 whitespace-pre-line',
                                    message.from === 'user'
                                        ? 'ml-auto bg-ink text-paper'
                                        : 'bg-sand',
                                )}
                            >
                                {message.text}
                            </p>
                        ))}
                        {busy && <p className="text-stone">Typing…</p>}
                        <div ref={end} />
                    </div>
                    <form
                        onSubmit={submit}
                        className="flex gap-2 border-t border-line p-3"
                    >
                        <input
                            aria-label="Your message"
                            value={input}
                            maxLength={chat.max}
                            onChange={(event) => setInput(event.target.value)}
                            placeholder="Type your message…"
                            className="h-10 flex-1 border-b border-line bg-transparent text-sm outline-none focus:border-ink"
                        />
                        <button
                            type="submit"
                            aria-label="Send"
                            disabled={busy}
                            className="inline-flex size-10 items-center justify-center rounded-full bg-ink text-paper disabled:opacity-60"
                        >
                            <Send className="size-4" />
                        </button>
                    </form>
                </section>
            )}
            <button
                type="button"
                aria-label={open ? 'Close chat' : 'Open chat'}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="inline-flex size-13 items-center justify-center rounded-full bg-brass text-paper shadow-[0_12px_28px_-10px_rgb(0_0_0/0.45)] transition-transform hover:-translate-y-0.5"
            >
                <MessageCircle className="size-6" />
            </button>
        </div>
    );
}
