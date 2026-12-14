import type { Line } from '@/lib/types';

/** Indeks kalimat terakhir dengan `s <= t` (pencarian biner). -1 bila sebelum kalimat pertama. */
export function locate(lines: Pick<Line, 's'>[], t: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    const s = lines[m].s;
    if (s == null) {
      hi = m - 1;
      continue;
    }
    if (s <= t) {
      ans = m;
      lo = m + 1;
    } else hi = m - 1;
  }
  return ans;
}

/**
 * Mode "terkendali": engine yang memutuskan kapan pindah kalimat
 * (ulang, jeda, berhenti tiap kalimat, loop kalimat, mode Tulis). Kalau tidak, teks hanya mengikuti video.
 */
export function isControlled(s: { mode: string; rep: number; gap: number; pauseEach: boolean; loop?: boolean }): boolean {
  return s.mode === 'tulis' || s.rep > 1 || s.gap > 0 || s.pauseEach || !!s.loop;
}
