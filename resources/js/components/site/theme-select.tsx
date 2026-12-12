import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export type ThemeSelectOption = { value: string; label: string };

// Radix items cannot have an empty value, so "no selection" is mapped to this.
const EMPTY = '__empty__';

/**
 * The public site's dropdown. It behaves like a native <select>: it submits
 * `name` with its parent form (through a hidden input) and works as a
 * controlled (`value`) or uncontrolled (`defaultValue`) field. The first,
 * empty-valued entry (`emptyLabel`) is the "nothing chosen" state.
 */
export function ThemeSelect({
    id,
    name,
    options,
    emptyLabel,
    value,
    defaultValue = '',
    onValueChange,
    className = '',
}: {
    id?: string;
    name?: string;
    options: ThemeSelectOption[];
    emptyLabel: string;
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    className?: string;
}) {
    const [inner, setInner] = useState(defaultValue);
    const current = value ?? inner;
    const items = [{ value: '', label: emptyLabel }, ...options];
    const selected = items.find((item) => item.value === current);

    return (
        <>
            <SelectPrimitive.Root
                value={current === '' ? EMPTY : current}
                onValueChange={(next) => {
                    const real = next === EMPTY ? '' : next;
                    setInner(real);
                    onValueChange?.(real);
                }}
            >
                <SelectPrimitive.Trigger
                    id={id}
                    className={`practice-select-trigger ${className}`}
                    data-empty={current === ''}
                >
                    <span>{selected?.label ?? emptyLabel}</span>
                    <ChevronDown aria-hidden="true" strokeWidth={1.5} />
                </SelectPrimitive.Trigger>
                <SelectPrimitive.Portal>
                    <SelectPrimitive.Content
                        className="practice-select-content"
                        position="popper"
                        sideOffset={8}
                        data-lenis-prevent
                    >
                        <SelectPrimitive.Viewport>
                            {items.map((item) => (
                                <SelectPrimitive.Item
                                    key={item.value || EMPTY}
                                    value={
                                        item.value === '' ? EMPTY : item.value
                                    }
                                    className="practice-select-item"
                                >
                                    <SelectPrimitive.ItemText>
                                        {item.label}
                                    </SelectPrimitive.ItemText>
                                    <SelectPrimitive.ItemIndicator>
                                        <Check
                                            aria-hidden="true"
                                            strokeWidth={1.5}
                                        />
                                    </SelectPrimitive.ItemIndicator>
                                </SelectPrimitive.Item>
                            ))}
                        </SelectPrimitive.Viewport>
                    </SelectPrimitive.Content>
                </SelectPrimitive.Portal>
            </SelectPrimitive.Root>
            {name && <input type="hidden" name={name} value={current} />}
        </>
    );
}
