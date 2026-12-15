import { withMark, type Tone } from './pinyin';

/** Satu entri CC-CEDICT. */
export interface DictEntry {
  /** Tradisional, sederhana. */
  t: string;
  s: string;
  /** Pinyin bertanda (nǐ hǎo). */
  py: string;
  /** Arti (bahasa Inggris, sesuai sumber). */
  d: string[];
}

const LINE = /^(\S+)\s+(\S+)\s+\[([^\]]*)\]\s+\/(.*)\/\s*$/;

/** "ni3 hao3" → "nǐ hǎo"; huruf besar dipertahankan; u: → ü; nada 5 = tanpa tanda. */
export function numberedToMarked(py: string): string {
  return py
    .split(/\s+/)
    .filter(Boolean)
    .map((syl) => {
      const m = /^([A-Za-z:]+)([1-5])$/.exec(syl);
      if (!m) return syl.replace(/u:/g, 'ü').replace(/U:/g, 'Ü');
      const cap = m[1][0] !== m[1][0].toLowerCase();
      const base = m[1].toLowerCase().replace(/u:/g, 'v');
      const out = withMark(base, Number(m[2]) as Tone);
      return cap ? out[0].toUpperCase() + out.slice(1) : out;
    })
    .join(' ');
}

/** Satu baris CC-CEDICT, atau null untuk komentar/baris rusak. */
export function parseLine(line: string): DictEntry | null {
  if (!line || line.startsWith('#')) return null;
  const m = LINE.exec(line.trim());
  if (!m) return null;
  const d = m[4].split('/').filter(Boolean);
  if (!d.length) return null;
  return { t: m[1], s: m[2], py: numberedToMarked(m[3]), d };
}

/** Kelompokkan per hanzi (sederhana dan tradisional sama-sama jadi kunci). */
export function indexEntries(entries: DictEntry[]): Map<string, DictEntry[]> {
  const map = new Map<string, DictEntry[]>();
  const add = (k: string, e: DictEntry) => {
    const list = map.get(k);
    if (!list) map.set(k, [e]);
    else if (!list.includes(e)) list.push(e);
  };
  for (const e of entries) {
    add(e.s, e);
    if (e.t !== e.s) add(e.t, e);
  }
  return map;
}

/** Arti ringkas: buang referensi silang yang panjang, maksimal `n` arti. */
export function shortDefs(e: DictEntry, n = 4): string[] {
  return e.d.filter((x) => !/^(see also|variant of|old variant of|CL:)/i.test(x)).slice(0, n);
}
