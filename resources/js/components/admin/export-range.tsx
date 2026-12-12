import { Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Picks a date range and downloads it as a spreadsheet. */
export function ExportRange({ url }: { url: string }) {
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const ready = from !== '' && to !== '' && from <= to;
    const href = `${url}?from=${from}&to=${to}`;

    return (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
            <label className="grid gap-1 text-sm">
                From
                <Input
                    type="date"
                    value={from}
                    max={to || undefined}
                    onChange={(event) => setFrom(event.target.value)}
                />
            </label>
            <label className="grid gap-1 text-sm">
                To
                <Input
                    type="date"
                    value={to}
                    min={from || undefined}
                    onChange={(event) => setTo(event.target.value)}
                />
            </label>
            {ready ? (
                <Button asChild>
                    <a href={href}>
                        <Download /> Download Excel
                    </a>
                </Button>
            ) : (
                <Button disabled>
                    <Download /> Download Excel
                </Button>
            )}
        </div>
    );
}
