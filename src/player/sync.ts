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
  /** Shadowing (Dengar): jeda = 1,2 × durasi kalimat agar sempat menirukan. */
  shadow?: boolean;
}

/** Durasi kalimat (detik): dari timestamp, atau perkiraan ±0,3 dtk per karakter untuk TTS. */
export function lineDur(line: Pick<Line, 's' | 'e' | 'zh'> | undefined, rate = 1): number {
  if (!line) return 0;
  if (line.s != null && line.e != null && line.e > line.s) return (line.e - line.s) / rate;
  return (Array.from(line.zh.replace(/[^\u3400-\u9fff]/g, '')).length * 0.3) / rate;
}

/**
 * Pengaturan yang benar-benar berlaku di mode aktif. Tiap pengaturan hanya
 * berlaku di mode tempat ia bisa dilihat: ulang/jeda/bacakan arti di Dengar,
 * berhenti tiap kalimat di Baca. Loop Kalimat (dock) berlaku di semua mode.
 */
export function effective(s: PlaySettings, dur = 0) {
  const listen = s.mode === 'dengar';
  const shadow = listen && !!s.shadow;
  return {
    rep: listen ? Math.max(1, s.rep) : 1,
    gap: listen ? (shadow ? Math.max(s.gap, Math.round(dur * 12) / 10, 1) : s.gap) : 0,
    shadow,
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
  return e.stop || e.loop || e.shadow || e.rep > 1 || e.gap > 0;
}
