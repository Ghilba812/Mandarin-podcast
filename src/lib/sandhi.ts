import { syllables, withMark, type Syllable } from './pinyin';

/**
 * Bantuan perubahan nada (tone sandhi) — hanya petunjuk ucapan, tidak mengubah data.
 * Aturan yang dipakai (sederhana, umum di buku pelajaran):
 *  - 3 + 3 → 2 + 3 (nǐ hǎo dibaca ní hǎo). Rangkaian 3-3-3 diperlakukan berpasangan dari kiri; hasilnya bisa
 *    berbeda dari ucapan penutur menurut pengelompokan kata, jadi ditandai "perkiraan".
 *  - 一 yī: sebelum nada 4 (atau netral dari nada 4) → yí; sebelum nada 1/2/3 → yì. Tetap yī saat
 *    menghitung, di akhir, atau sebagai angka urutan — tidak bisa dideteksi otomatis, jadi hanya petunjuk.
 *  - 不 bù: sebelum nada 4 → bú.
 */
export interface SandhiHint {
  /** Indeks suku kata yang berubah. */
  at: number;
  from: string;
  to: string;
  rule: '3-3' | 'yi' | 'bu';
}

export interface SyllableHz extends Syllable {
  hz?: string;
}

export function sandhi(syls: SyllableHz[]): SandhiHint[] {
  const out: SandhiHint[] = [];
  for (let i = 0; i < syls.length - 1; i++) {
    const a = syls[i];
    const b = syls[i + 1];
    if (!a.tone || !b.tone) continue;
    if (a.tone === 3 && b.tone === 3) {
      out.push({ at: i, from: withMark(a.base, 3), to: withMark(a.base, 2), rule: '3-3' });
      i++; // pasangan berikutnya mulai setelah ini
      continue;
    }
    if (a.base === 'yi' && a.tone === 1 && (a.hz == null || a.hz === '一') && b.tone !== 5) {
      out.push({ at: i, from: 'yī', to: b.tone === 4 ? 'yí' : 'yì', rule: 'yi' });
    } else if (a.base === 'bu' && a.tone === 4 && (a.hz == null || a.hz === '不') && b.tone === 4) {
      out.push({ at: i, from: 'bù', to: 'bú', rule: 'bu' });
    }
  }
  return out;
}

export const RULE_TEXT: Record<SandhiHint['rule'], string> = {
  '3-3': 'dua nada 3 berurutan: yang pertama diucapkan nada 2',
  yi: '一 berubah nada menurut suku kata berikutnya',
  bu: '不 sebelum nada 4 diucapkan nada 2',
};

/**
 * Petunjuk sandhi untuk satu kata dalam kalimat. `words` = [hanzi, pinyin] per kata kalimat itu,
 * `k` = indeks kata. Konteks satu suku kata sebelum/sesudah ikut dihitung.
 */
export function wordSandhi(words: [string, string][], k: number): { hints: SandhiHint[]; read: string } | null {
  const flat: SyllableHz[] = [];
  let start = -1;
  let end = -1;
  for (let j = 0; j < words.length; j++) {
    const s = syllables(words[j][1] ?? '');
    if (!s || !s.length) continue;
    const hz = Array.from(words[j][0]);
    if (j === k) start = flat.length;
    s.forEach((x, n) => flat.push({ ...x, hz: hz.length === s.length ? hz[n] : undefined }));
    if (j === k) end = flat.length;
  }
  if (start < 0) return null;
  const hints = sandhi(flat).filter((h) => h.at >= start && h.at < end);
  if (!hints.length) return null;
  const read = flat
    .slice(start, end)
    .map((s, n) => hints.find((h) => h.at === start + n)?.to ?? withMark(s.base, s.tone))
    .join(' ');
  return { hints, read };
}
