import type { Line } from '@/lib/types';
import { useApp } from '@/store/app';

/** Kalimat sebagai deretan kata ber-pinyin (ruby). Ketuk kata → popover arti. */
export function Words({ line }: { line: Line }) {
  const showPopover = useApp((s) => s.showPopover);
  const active = useApp((s) => s.popover?.word);
  if (line.bad) return <>{line.zh}</>;
  return (
    <>
      {line.w.map((w, j) =>
        w.length > 1 && w[1] ? (
          <ruby
            key={j}
            className={active === w ? 'w on' : 'w'}
            onClick={(e) => {
              e.stopPropagation();
              const r = e.currentTarget.getBoundingClientRect();
              showPopover({ word: w, rect: { left: r.left, top: r.top, bottom: r.bottom, width: r.width } });
            }}
          >
            {w[0]}
            <rt>{w[1]}</rt>
          </ruby>
        ) : (
          <span key={j}>{w[0]}</span>
        ),
      )}
    </>
  );
}
