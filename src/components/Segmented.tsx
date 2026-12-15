import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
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

/**
 * Kontrol segmen (Radix ToggleGroup, satu pilihan wajib). Latar pilihan aktif
 * adalah satu pil yang meluncur ke item yang dipilih (CSS transform, pegas ringan).
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = 'md',
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegOption<T>[];
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number; ready: boolean } | null>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[data-state="on"]');
      if (!on) return setPill(null);
      setPill((p) => ({ x: on.offsetLeft, w: on.offsetWidth, ready: !!p }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, options.length]);

  return (
    <TG.Root
      ref={root}
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn('relative isolate inline-flex items-center gap-0.5 rounded-lg bg-subtle p-1', className)}
    >
      {pill && (
        <span
          aria-hidden
          className={cn('seg-pill absolute top-1 bottom-1 left-0 -z-10 rounded-md bg-surface shadow-[0_1px_2px_rgb(var(--shadow-color)/0.12)]', pill.ready && 'seg-pill-move')}
          style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
        />
      )}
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
            'text-ink-2 transition-colors hover:text-ink data-[state=on]:text-ink',
            !pill && 'data-[state=on]:bg-surface',
          )}
        >
          {o.label}
        </TG.Item>
      ))}
    </TG.Root>
  );
}
