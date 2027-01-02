import { useEffect, useMemo, useRef, useState } from 'react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ImageSpec } from '@/lib/image-specs';
import {
    findWrongShape,
    recommendedText,
    useImageSizeCheck,
} from '@/lib/image-specs';
import { shrinkImage } from '@/lib/shrink-image';

const FORMAT_NAMES: Record<string, string> = {
    'image/webp': 'WebP',
    'image/jpeg': 'JPG',
    'image/png': 'PNG',
};

/**
 * File input for one or more images. Large photos are made smaller before they are
 * sent, and the server stores every image as WebP. Files of the wrong format or
 * still over the limit are refused, and so is a building photo of the wrong
 * shape; anywhere else a wrong shape only warns.
 */
export function ImageInput({
    id,
    label,
    spec,
    maxKb,
    accept = 'image/jpeg,image/png,image/webp',
    multiple = false,
    files,
    onChange,
    error,
}: {
    id: string;
    label: string;
    spec: ImageSpec;
    maxKb: number;
    accept?: string;
    multiple?: boolean;
    files: File[];
    onChange: (files: File[]) => void;
    error?: string;
}) {
    const { warnings, check } = useImageSizeCheck(spec);
    const [refused, setRefused] = useState<string>();
    const [preparing, setPreparing] = useState(false);
    const latestPick = useRef(0);
    const previews = useMemo(
        () => files.map((file) => URL.createObjectURL(file)),
        [files],
    );

    useEffect(
        () => () => previews.forEach((url) => URL.revokeObjectURL(url)),
        [previews],
    );

    const formats = accept.split(',');
    const formatNames = formats
        .map((format) => FORMAT_NAMES[format] ?? format)
        .join(', ');

    async function pick(input: HTMLInputElement) {
        const chosen = Array.from(input.files ?? []);
        const thisPick = ++latestPick.current;
        const wrongFormat = chosen.find((f) => !formats.includes(f.type));
        const wrongShape = wrongFormat
            ? null
            : await findWrongShape(chosen, spec);
        let picked = chosen;

        if (thisPick !== latestPick.current) {
            return;
        }

        if (!wrongFormat && !wrongShape) {
            // Saving before this is done sends the originals.
            onChange(chosen);
            setPreparing(true);
            picked = await Promise.all(chosen.map(shrinkImage));

            if (thisPick !== latestPick.current) {
                return;
            }
        }

        setPreparing(false);

        const tooBig = picked.find((f) => f.size > maxKb * 1024);
        const problem = wrongFormat
            ? `Only ${formatNames} images are allowed.`
            : wrongShape
              ? wrongShape
              : tooBig
                ? `${tooBig.name} is too big. The limit is ${maxKb / 1024} MB.`
                : undefined;

        setRefused(problem);

        if (problem) {
            input.value = '';
            onChange([]);
            void check([]);

            return;
        }

        onChange(picked);
        void check(chosen);
    }

    return (
        <div className="grid content-start gap-2 md:col-span-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                type="file"
                accept={accept}
                multiple={multiple}
                onChange={(event) => void pick(event.target)}
            />
            <p className="text-xs text-muted-foreground">
                {formatNames} · made smaller automatically ·{' '}
                {recommendedText(spec)}
            </p>
            {preparing && (
                <p role="status" className="text-xs">
                    Preparing the picture…
                </p>
            )}
            {previews.length > 0 && (
                <ul className="flex flex-wrap gap-3">
                    {previews.map((url, index) => (
                        <li
                            key={url}
                            className="size-24 overflow-hidden rounded-md border"
                        >
                            <img
                                src={url}
                                alt={files[index]?.name ?? ''}
                                className="h-full w-full object-cover"
                            />
                        </li>
                    ))}
                </ul>
            )}
            {warnings.length > 0 && (
                <div
                    role="status"
                    className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs"
                >
                    {warnings.map((warning) => (
                        <p key={warning}>{warning}</p>
                    ))}
                    <p className="text-muted-foreground">
                        You can still upload it; this is only a recommendation.
                    </p>
                </div>
            )}
            <InputError message={refused ?? error} />
        </div>
    );
}
