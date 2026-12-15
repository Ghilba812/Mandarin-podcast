import { ArrowRight } from 'lucide-react';
import type { Lesson, Progress } from '@/lib/types';
import { retryQueue } from '@/lib/stats';
import { todayPlan, type TodayAction } from '@/lib/today';
import { needsBackup } from '@/lib/backup';
import { dueCount, readyToMaster } from '@/lib/vocab';
import { today } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { backupNow } from './BackupPanel';

/** "Hari ini": rekomendasi tindakan dari aturan sederhana (lib/today.ts). */
export function TodayPanel({ lessons, progress }: { lessons: Lesson[]; progress: Record<string, Progress | undefined> }) {
  const vocab = useApp((s) => s.vocab);
  const marks = useApp((s) => s.marks);
  const lastBackup = useSettings((s) => s.lastBackup);
  const t = today();
  const mine = lessons.filter((l) => !l.builtin);
  const weak: Record<string, number> = {};
  for (const l of lessons) weak[l.id] = retryQueue(progress[l.id]?.sc, l.lines.length).length;
  const plan = todayPlan({
    due: dueCount(vocab, t),
    lessons: lessons.map((l) => ({ id: l.id, title: l.title, n: l.lines.length, builtin: l.builtin })),
    progress,
    weak,
    backupDue: needsBackup(lastBackup, t, mine.length > 0 || vocab.length > 0),
    ready: vocab.filter((v) => readyToMaster(v) && marks[v.hz] !== 'hafal').length,
  });
  if (!plan.length) return null;
  const app = useApp.getState();

  const open = async (id: string, then?: () => void) => {
    app.openPanel(null);
    if (app.lesson?.id !== id) await app.openLesson(id);
    then?.();
  };

  const act = (a: TodayAction): [string, () => void] => {
    switch (a.kind) {
      case 'review':
        return [`Ulas ${a.count} kata yang jatuh tempo`, () => app.openPanel('vocab')];
      case 'retry':
        return [
          `Ulangi ${a.count} kalimat dikte < 80% · ${a.title}`,
          () =>
            void open(a.lesson, () => {
              useSettings.getState().update({ mode: 'tulis' });
              const s = useApp.getState();
              const q = retryQueue(s.progress.sc, s.lesson?.lines.length ?? 0);
              if (q.length) {
                s.setRetry(true);
                engine.playLine(q[0]);
              }
            }),
        ];
      case 'continue':
        return [`Lanjutkan ${a.title} (${a.pct}%)`, () => void open(a.lesson)];
      case 'ready':
        return [`${a.count} kata siap ditandai Hafal`, () => app.openPanel('vocab')];
      case 'backup':
        return ['Buat cadangan (sudah lebih dari 7 hari)', () => void backupNow().catch((e) => app.notify((e as Error).message))];
    }
  };

  return (
    <section aria-label="Hari ini" className="mb-5">
      <h3 className="mb-2 text-xs font-semibold text-ink-2">Hari ini</h3>
      <ul className="overflow-hidden rounded-lg border border-hairline bg-surface">
        {plan.map((a, k) => {
          const [label, run] = act(a);
          return (
            <li key={k} className="border-b border-hairline last:border-0">
              <button
                type="button"
                onClick={run}
                className="press flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] outline-none hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-vermilion"
              >
                <span className="min-w-0 text-pretty">{label}</span>
                <ArrowRight className="size-4 shrink-0 text-ink-2" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
