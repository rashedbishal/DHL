import { useEffect, useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ImageSpec } from '@/lib/image-specs';
import { recommendedText, useImageSizeCheck } from '@/lib/image-specs';

const FORMAT_NAMES: Record<string, string> = {
    'image/webp': 'WebP',
    'image/jpeg': 'JPG',
    'image/png': 'PNG',
};

/**
 * File input for one or more images. Files of the wrong format or over the size
 * limit are refused; a wrong shape only warns. The server checks the same limits.
 */
export function ImageInput({
    id,
    label,
    spec,
    maxKb,
    accept = 'image/webp',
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

    function pick(input: HTMLInputElement) {
        const picked = Array.from(input.files ?? []);
        const wrongFormat = picked.find((f) => !formats.includes(f.type));
        const tooBig = picked.find((f) => f.size > maxKb * 1024);
        const problem = wrongFormat
            ? `Only ${formatNames} images are allowed.`
            : tooBig
              ? `${tooBig.name} is ${Math.round(tooBig.size / 1024)} KB. The limit is ${maxKb} KB.`
              : undefined;

        setRefused(problem);

        if (problem) {
            input.value = '';
            onChange([]);
            void check([]);

            return;
        }

        onChange(picked);
        void check(picked);
    }

    return (
        <div className="grid content-start gap-2 md:col-span-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                type="file"
                accept={accept}
                multiple={multiple}
                onChange={(event) => pick(event.target)}
            />
            <p className="text-xs text-muted-foreground">
                {formatNames} only · max {maxKb} KB each ·{' '}
                {recommendedText(spec)}
            </p>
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
