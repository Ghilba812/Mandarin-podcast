import { grid, level, streak, total, type Day } from '@/lib/activity';
import { today } from '@/lib/text';
import { useActivity } from '@/store/activity';

const WEEKS = 15;
/** Satu hue (aksen) dari terang ke pekat, dicampur dengan latar agar benar di tema terang dan gelap. */
const FILL = [
  'var(--bg-subtle)',
  'color-mix(in srgb, var(--accent-primary) 28%, var(--bg-subtle))',
  'color-mix(in srgb, var(--accent-primary) 50%, var(--bg-subtle))',
  'color-mix(in srgb, var(--accent-primary) 75%, var(--bg-subtle))',
  'var(--accent-primary)',
];
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const mins = (s: number) => Math.round(s / 60);
const describe = (date: string, d: Day | undefined) =>
  d ? `${date}: ${mins(d.sec)} menit, ${d.lines} kalimat, ${d.dict} dikte (${d.good} ≥ 80%), ${d.cards} kartu` : `${date}: belum belajar`;

/** Riwayat belajar: runtunan, ringkasan 7 hari, kalender 15 minggu. Semua dari IndexedDB lokal. */
export function HistoryPanel() {
  const days = useActivity((s) => s.days);
  const t = today();
  const week = total(days, t, 7);
  const run = streak(days, t);
  const cols = grid(t, WEEKS);
  if (!Object.keys(days).length) return null;

  return (
    <section aria-label="Riwayat belajar" className="mb-5">
      <h3 className="mb-2 text-xs font-semibold text-ink-2">Riwayat</h3>
      <div className="rounded-lg border border-hairline bg-surface p-3">
        <dl className="grid grid-cols-4 gap-2 text-center">
          {[
            ['Runtunan', `${run} hari`],
            ['Menit · 7 hr', `${mins(week.sec)}`],
            ['Dikte ≥80%', `${week.good}/${week.dict}`],
            ['Kartu · 7 hr', `${week.cards}`],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[11px] text-ink-2">{k}</dt>
              <dd className="num text-[15px] font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex gap-1.5">
          <div className="grid grid-rows-7 gap-[3px] pt-px text-[9px] leading-[11px] text-ink-2" aria-hidden>
            {DAYS.map((d, k) => (
              <span key={d}>{k % 2 === 0 ? d : ''}</span>
            ))}
          </div>
          <div className="grid flex-1 grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`Kalender ${WEEKS} minggu terakhir. Runtunan ${run} hari.`}>
            {cols.flat().map((date, k) =>
              date ? (
                <span
                  key={k}
                  title={describe(date, days[date])}
                  className="aspect-square min-h-[9px] rounded-[2px]"
                  style={{ background: FILL[level(days[date])], outline: date === t ? '1px solid var(--ink-secondary)' : undefined }}
                />
              ) : (
                <span key={k} />
              ),
            )}
          </div>
        </div>
        <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-ink-2" aria-hidden>
          Sedikit
          {FILL.map((f, k) => (
            <span key={k} className="size-[9px] rounded-[2px]" style={{ background: f }} />
          ))}
          Banyak
        </div>
      </div>
    </section>
  );
}
