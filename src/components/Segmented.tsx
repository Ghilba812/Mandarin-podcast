import type { ReactNode } from 'react';
import { ToggleGroup as TG } from 'radix-ui';
import { cn } from '@/lib/utils';

export interface SegOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Label aksesibel bila `label` hanya ikon. */
  aria?: string;
  title?: string;
  disabled?: boolean;
}

/** Kontrol segmen (Radix ToggleGroup, satu pilihan wajib). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'md',
  tone = 'light',
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegOption<T>[];
  label: string;
  size?: 'sm' | 'md';
  tone?: 'light' | 'dark';
  className?: string;
}) {
  return (
    <TG.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-lg p-1',
        tone === 'light' ? 'bg-subtle' : 'bg-[#1d1d1b]',
        className,
      )}
    >
      {options.map((o) => (
        <TG.Item
          key={o.value}
          value={o.value}
          aria-label={o.aria}
          title={o.title}
          disabled={o.disabled}
          className={cn(
            'press inline-flex items-center justify-center gap-1.5 rounded-md font-semibold whitespace-nowrap outline-none disabled:opacity-40',
            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-vermilion',
            size === 'md' ? 'h-8 px-3 text-[13px]' : 'h-7 px-2.5 text-xs',
            tone === 'light'
              ? 'text-ink-2 hover:text-ink data-[state=on]:bg-surface data-[state=on]:text-ink data-[state=on]:shadow-[0_1px_2px_rgb(17_17_17/0.1)]'
              : 'text-[#b9b6ad] hover:text-white data-[state=on]:bg-[#3a3936] data-[state=on]:text-white',
          )}
        >
          {o.label}
        </TG.Item>
      ))}
    </TG.Root>
  );
}
