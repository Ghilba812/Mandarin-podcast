import { completion } from './stats';
import type { Progress } from './types';

export interface TodayInput {
  due: number;
  /** Pelajaran milik pengguna (bukan bawaan) + bawaan, dengan jumlah kalimat. */
  lessons: { id: string; title: string; n: number; builtin?: boolean }[];
  progress: Record<string, Progress | undefined>;
  /** Kalimat dikte < 80% per pelajaran. */
  weak: Record<string, number>;
  backupDue: boolean;
  ready: number;
}

export type TodayAction =
  | { kind: 'review'; count: number }
  | { kind: 'retry'; lesson: string; title: string; count: number }
  | { kind: 'continue'; lesson: string; title: string; pct: number }
  | { kind: 'ready'; count: number }
  | { kind: 'backup' };

/**
 * Rekomendasi "Hari ini" dengan aturan sederhana yang bisa diperiksa:
 * 1. ulasan kosakata jatuh tempo; 2. kalimat dikte lemah (pelajaran dengan antrean terbanyak);
 * 3. lanjutkan pelajaran yang sudah dimulai tapi belum selesai (paling jauh dulu);
 * 4. kata siap Hafal; 5. pengingat cadangan. Paling banyak 4 butir.
 */
export function todayPlan(x: TodayInput): TodayAction[] {
  const out: TodayAction[] = [];
  if (x.due > 0) out.push({ kind: 'review', count: x.due });
  const weak = Object.entries(x.weak)
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])[0];
  const title = (id: string) => x.lessons.find((l) => l.id === id)?.title ?? '';
  if (weak && x.lessons.some((l) => l.id === weak[0])) out.push({ kind: 'retry', lesson: weak[0], title: title(weak[0]), count: weak[1] });
  const going = x.lessons
    .map((l) => ({ l, c: completion(x.progress[l.id], l.n) }))
    .filter(({ l, c }) => x.progress[l.id] && c > 0 && c < 1)
    .sort((a, b) => b.c - a.c)[0];
  if (going) out.push({ kind: 'continue', lesson: going.l.id, title: going.l.title, pct: Math.round(going.c * 100) });
  if (x.ready > 0) out.push({ kind: 'ready', count: x.ready });
  if (x.backupDue) out.push({ kind: 'backup' });
  return out.slice(0, 4);
}
