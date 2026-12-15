import { addDays } from './vocab';

/** Ringkasan aktivitas satu hari (kunci = tanggal lokal YYYY-MM-DD). */
export interface Day {
  /** Detik memutar (media atau suara AI). */
  sec: number;
  /** Kalimat yang diputar sampai berganti. */
  lines: number;
  /** Jawaban dikte kalimat; `good` = skor ≥ 80. */
  dict: number;
  good: number;
  /** Kartu kosakata yang dinilai. */
  cards: number;
}

export const EMPTY: Day = { sec: 0, lines: 0, dict: 0, good: 0, cards: 0 };

export const validDay = (d: unknown): d is Day =>
  !!d && typeof d === 'object' && (['sec', 'lines', 'dict', 'good', 'cards'] as const).every((k) => typeof (d as Record<string, unknown>)[k] === 'number');

export function addTo(day: Day | undefined, patch: Partial<Day>): Day {
  const d = { ...EMPTY, ...day };
  for (const k of Object.keys(patch) as (keyof Day)[]) d[k] += patch[k] ?? 0;
  return d;
}

/** Hari yang dihitung "belajar": ≥ 1 menit diputar, ≥ 1 dikte, atau ≥ 1 kartu. */
export const active = (d: Day | undefined) => !!d && (d.sec >= 60 || d.dict > 0 || d.cards > 0);

/** Hari berturut-turut sampai hari ini (hari ini belum aktif tidak memutus runtunan kemarin). */
export function streak(days: Record<string, Day>, today: string): number {
  let n = 0;
  let d = active(days[today]) ? today : addDays(today, -1);
  while (active(days[d])) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Jumlah n hari terakhir (termasuk hari ini). */
export function total(days: Record<string, Day>, today: string, n: number): Day {
  let t = { ...EMPTY };
  for (let k = 0; k < n; k++) t = addTo(t, days[addDays(today, -k)] ?? {});
  return t;
}

/** Tingkat 0–4 untuk kalender (menurut menit diputar + aktivitas latihan). */
export function level(d: Day | undefined): 0 | 1 | 2 | 3 | 4 {
  if (!active(d)) return 0;
  const score = d!.sec / 60 + d!.dict * 0.5 + d!.cards * 0.25;
  return score >= 45 ? 4 : score >= 20 ? 3 : score >= 8 ? 2 : 1;
}

/** Kisi kalender: `weeks` kolom × 7 baris (Senin–Minggu), kolom terakhir berisi hari ini. null = masa depan. */
export function grid(today: string, weeks: number): (string | null)[][] {
  const [y, m, d] = today.split('-').map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Senin = 0
  const start = addDays(today, -dow - (weeks - 1) * 7);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, r) => {
      const date = addDays(start, w * 7 + r);
      return date > today ? null : date;
    }),
  );
}
