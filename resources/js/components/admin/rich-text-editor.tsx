import { Color, FontSize, TextStyle } from '@tiptap/extension-text-style';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const COLORS = [
    { name: 'Ink', value: '#1d2a26' },
    { name: 'Brass', value: '#a67c45' },
    { name: 'Grey', value: '#6b7280' },
    { name: 'Red', value: '#b91c1c' },
    { name: 'Green', value: '#15803d' },
    { name: 'Blue', value: '#1d4ed8' },
];

/** Must stay within RichTextStyleSanitizer's 8–72px range. */
const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32];

/**
 * Rich text editor (Tiptap). The server sanitises the HTML again, so the
 * formatting offered here must match App\Services\RichTextSanitizer.
 */
export default function RichTextEditor({
    id,
    value,
    onChange,
}: {
    id: string;
    value: string;
    onChange: (html: string) => void;
}) {
    const [link, setLink] = useState<string | null>(null);
    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: { levels: [2, 3, 4] },
                code: false,
                codeBlock: false,
                link: {
                    openOnClick: false,
                    autolink: true,
                    defaultProtocol: 'https',
                    protocols: ['http', 'https', 'mailto'],
                },
            }),
            TextStyle,
            Color,
            FontSize,
        ],
        content: value,
        editorProps: {
            attributes: {
                id,
                role: 'textbox',
                'aria-multiline': 'true',
                class: 'min-h-48 max-h-[32rem] overflow-y-auto px-3 py-2 text-sm outline-none [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_h4]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5',
            },
        },
        onUpdate: ({ editor: current }) =>
            onChange(current.isEmpty ? '' : current.getHTML()),
    });

    const active = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            bold: e?.isActive('bold'),
            italic: e?.isActive('italic'),
            underline: e?.isActive('underline'),
            strike: e?.isActive('strike'),
            h2: e?.isActive('heading', { level: 2 }),
            h3: e?.isActive('heading', { level: 3 }),
            h4: e?.isActive('heading', { level: 4 }),
            bullet: e?.isActive('bulletList'),
            ordered: e?.isActive('orderedList'),
            quote: e?.isActive('blockquote'),
            link: e?.isActive('link'),
            size: e?.getAttributes('textStyle').fontSize as string | undefined,
        }),
    });

    if (!editor) {
        return null;
    }

    const chain = () => editor.chain().focus();
    const tool = (
        label: string,
        title: string,
        pressed: boolean | undefined,
        run: () => void,
    ) => (
        <button
            key={title}
            type="button"
            title={title}
            aria-label={title}
            aria-pressed={Boolean(pressed)}
            onClick={run}
            className={cn(
                'h-8 min-w-8 rounded px-2 text-xs hover:bg-muted',
                pressed && 'bg-muted font-semibold',
            )}
        >
            {label}
        </button>
    );

    function applyLink() {
        const url = (link ?? '').trim();

        if (url) {
            chain().extendMarkRange('link').setLink({ href: url }).run();
        } else {
            chain().extendMarkRange('link').unsetLink().run();
        }

        setLink(null);
    }

    return (
        <div className="rounded-md border focus-within:border-ring">
            <div className="flex flex-wrap items-center gap-1 border-b p-1">
                {tool('B', 'Bold', active?.bold, () =>
                    chain().toggleBold().run(),
                )}
                {tool('I', 'Italic', active?.italic, () =>
                    chain().toggleItalic().run(),
                )}
                {tool('U', 'Underline', active?.underline, () =>
                    chain().toggleUnderline().run(),
                )}
                {tool('S', 'Strikethrough', active?.strike, () =>
                    chain().toggleStrike().run(),
                )}
                {tool('H2', 'Heading', active?.h2, () =>
                    chain().toggleHeading({ level: 2 }).run(),
                )}
                {tool('H3', 'Subheading', active?.h3, () =>
                    chain().toggleHeading({ level: 3 }).run(),
                )}
                {tool('H4', 'Small heading', active?.h4, () =>
                    chain().toggleHeading({ level: 4 }).run(),
                )}
                {tool('• List', 'Bulleted list', active?.bullet, () =>
                    chain().toggleBulletList().run(),
                )}
                {tool('1. List', 'Numbered list', active?.ordered, () =>
                    chain().toggleOrderedList().run(),
                )}
                {tool('“ ”', 'Quote', active?.quote, () =>
                    chain().toggleBlockquote().run(),
                )}
                {tool('Link', 'Link', active?.link, () =>
                    setLink(
                        (editor.getAttributes('link').href as string) ?? '',
                    ),
                )}
                {tool('—', 'Divider', false, () =>
                    chain().setHorizontalRule().run(),
                )}
                {tool('Undo', 'Undo', false, () => chain().undo().run())}
                {tool('Redo', 'Redo', false, () => chain().redo().run())}
                <select
                    aria-label="Text size"
                    className="h-8 rounded border bg-transparent px-1 text-xs"
                    value={active?.size ?? ''}
                    onChange={(event) =>
                        event.target.value
                            ? chain().setFontSize(event.target.value).run()
                            : chain().unsetFontSize().run()
                    }
                >
                    <option value="">Size</option>
                    {FONT_SIZES.map((size) => (
                        <option key={size} value={`${size}px`}>
                            {size}
                        </option>
                    ))}
                </select>
                {COLORS.map((color) => (
                    <button
                        key={color.value}
                        type="button"
                        title={`${color.name} text`}
                        aria-label={`${color.name} text`}
                        onClick={() => chain().setColor(color.value).run()}
                        className="size-5 rounded-full border"
                        style={{ backgroundColor: color.value }}
                    />
                ))}
                {tool('Clear colour', 'Clear colour', false, () =>
                    chain().unsetColor().run(),
                )}
            </div>
            {link !== null && (
                <div className="flex gap-2 border-b p-2">
                    <Input
                        autoFocus
                        aria-label="Link address"
                        placeholder="https://… (empty removes the link)"
                        value={link}
                        onChange={(event) => setLink(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                applyLink();
                            }
                        }}
                    />
                    <Button type="button" size="sm" onClick={applyLink}>
                        Apply
                    </Button>
                </div>
            )}
            <EditorContent editor={editor} />
        </div>
    );
}
