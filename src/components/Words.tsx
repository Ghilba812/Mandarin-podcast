import type { Line } from '@/lib/types';
import { useApp } from '@/store/app';

/**
 * Kalimat sebagai deretan kata ber-pinyin (ruby). Arti dari field `w` pelajaran.
 * Hover (desktop) → Tooltip membaca data-l/data-k; klik → panel kata.
 */
export function Words({ line, at, saved, picked }: { line: Line; at: number; saved: Set<string>; picked: number }) {
  if (line.bad) return <>{line.zh}</>;
  return (
    <>
      {line.w.map((w, k) =>
        w.length > 1 && w[1] ? (
          <ruby
            key={k}
            data-l={at}
            data-k={k}
            className={['w', saved.has(w[0]) ? 'saved' : '', picked === k ? 'on' : ''].join(' ')}
            onClick={(e) => {
              e.stopPropagation();
              useApp.getState().pick({ word: w, line: at });
            }}
          >
            {w[0]}
            <rt>{w[1]}</rt>
          </ruby>
        ) : (
          <span key={k} className="punct">
            {w[0]}
          </span>
        ),
      )}
    </>
  );
}
