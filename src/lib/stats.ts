import type { Progress } from './types';

/** Seberapa jauh pelajaran sudah dibaca (kalimat terakhir yang dibuka), 0–1. */
export function completion(p: Pick<Progress, 'i'> | undefined, n: number): number {
  if (!p || n <= 0) return 0;
  return Math.max(0, Math.min(1, (p.i + 1) / n));
}

/** Jumlah kalimat dengan skor Tulis ≥ ambang (bawaan 80%). */
export function masteredCount(sc: Progress['sc'] | undefined, n: number, min = 80): number {
  if (!sc) return 0;
  return Object.entries(sc).filter(([k, v]) => Number(k) < n && v >= min).length;
}

/** Rata-rata skor (dibulatkan), null bila belum ada. */
export function accuracy(scores: number[]): number | null {
  if (!scores.length) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

/** 0.42 → "42%". */
export const pct = (x: number) => `${Math.round(x * 100)}%`;

/**
 * Antrean ulang dikte: kalimat yang sudah dicoba dengan skor < ambang, skor terendah dulu
 * (seri: urutan kalimat). Kalimat yang belum pernah dicoba tidak masuk.
 */
export function retryQueue(sc: Progress['sc'] | undefined, n: number, min = 80): number[] {
  if (!sc) return [];
  return Object.entries(sc)
    .map(([k, v]) => [Number(k), v] as const)
    .filter(([k, v]) => k < n && v < min)
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map(([k]) => k);
}

/** Kalimat berikutnya di antrean selain yang sedang dibuka; null bila kosong. */
export function nextInQueue(queue: number[], current: number): number | null {
  return queue.find((i) => i !== current) ?? null;
}
