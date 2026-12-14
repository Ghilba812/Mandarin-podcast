import type { Line } from '../types';

/** Satu kartu di transkrip: satu kalimat, atau satu paragraf (beberapa kalimat). */
export interface Block {
  /** Indeks kalimat pertama. */
  from: number;
  /** Indeks setelah kalimat terakhir (eksklusif). */
  to: number;
  /** Detik mulai kalimat pertama yang bertimestamp, atau null. */
  s: number | null;
  zh: string;
  tr: string;
}

/** Pelajaran punya field `group` di salah satu kalimatnya. */
export const hasGroups = (lines: Pick<Line, 'group'>[]): boolean => lines.some((l) => l.group != null);

/**
 * Susun kartu. Per paragraf: kalimat berurutan dengan `group` yang sama digabung;
 * kalimat tanpa `group` tetap jadi kartu sendiri.
 */
export function buildBlocks(lines: Pick<Line, 's' | 'zh' | 'tr' | 'group'>[], paragraph: boolean): Block[] {
  const out: Block[] = [];
  lines.forEach((l, i) => {
    const last = out[out.length - 1];
    const join = paragraph && last && l.group != null && lines[i - 1].group === l.group;
    if (join) {
      last.to = i + 1;
      last.zh += l.zh;
      last.tr = [last.tr, l.tr].filter(Boolean).join(' ');
      if (last.s == null) last.s = l.s;
    } else {
      out.push({ from: i, to: i + 1, s: l.s, zh: l.zh, tr: l.tr });
    }
  });
  return out;
}

/** Indeks kartu yang memuat kalimat `index`. */
export function blockOf(blocks: Pick<Block, 'from' | 'to'>[], index: number): number {
  return blocks.findIndex((b) => index >= b.from && index < b.to);
}
