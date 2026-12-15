import type { Line } from '@/lib/types';
import { masteryOf, pinyinVisible, type Marks, type PinyinMode } from '@/lib/mastery';
import { useApp } from '@/store/app';

/**
 * Kalimat sebagai deretan kata (arti dari field `w` pelajaran).
 * Status penguasaan → data-m; pinyin per kata sesuai mode (Mati / Kata Baru / Semua).
 * Hover (desktop) → Tooltip membaca data-l/data-k; klik → Inspektur Kata.
 */
export function Words({
  line,
  at,
  marks,
  pinyin,
  picked = -1,
}: {
  line: Line;
  at: number;
  marks: Marks;
  pinyin: PinyinMode;
  picked?: number;
}) {
  if (line.bad) return <>{line.zh}</>;
  return (
    <>
      {line.w.map((w, k) => {
        if (!(w.length > 1 && w[1]))
          return (
            <span key={k} className="punct">
              {w[0]}
            </span>
          );
        const m = masteryOf(marks, w[0]);
        const py = pinyinVisible(pinyin, m);
        // Kata dipilih dengan mouse/sentuh; keyboard memakai pintasan dan panel kata, jadi tabIndex -1 disengaja.
        return (
          // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
          <ruby
            key={k}
            data-l={at}
            data-k={k}
            data-m={m}
            className={picked === k ? 'w on' : 'w'}
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              const app = useApp.getState();
              app.pick({ word: w, line: at });
              if (matchMedia('(max-width: 1023px)').matches) app.setDrawer(true);
            }}
          >
            {w[0]}
            {/* Mode Kata Baru: pinyin kata Hafal disembunyikan tanpa mengubah tata letak. */}
            {pinyin !== 'off' && <rt className={py ? undefined : 'rt-hide'}>{w[1]}</rt>}
          </ruby>
        );
      })}
    </>
  );
}
