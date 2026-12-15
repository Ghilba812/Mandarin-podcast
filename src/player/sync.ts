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

interface PlaySettings {
  mode: string;
  rep: number;
  gap: number;
  pauseEach: boolean;
  sayTr?: boolean;
  loop?: boolean;
}

/**
 * Pengaturan yang benar-benar berlaku di mode aktif. Tiap pengaturan hanya
 * berlaku di mode tempat ia bisa dilihat: ulang/jeda/bacakan arti di Dengar,
 * berhenti tiap kalimat di Baca. Loop Kalimat (dock) berlaku di semua mode.
 */
export function effective(s: PlaySettings) {
  const listen = s.mode === 'dengar';
  return {
    rep: listen ? Math.max(1, s.rep) : 1,
    gap: listen ? s.gap : 0,
    sayTr: listen && !!s.sayTr,
    stop: s.mode === 'tulis' || (s.mode === 'baca' && s.pauseEach),
    loop: !!s.loop,
  };
}

/**
 * Mode "terkendali": engine yang memutuskan kapan pindah kalimat
 * (ulang, jeda, berhenti tiap kalimat, loop kalimat, mode Tulis). Kalau tidak, teks hanya mengikuti video.
 */
export function isControlled(s: PlaySettings): boolean {
  const e = effective(s);
  return e.stop || e.loop || e.rep > 1 || e.gap > 0;
}
