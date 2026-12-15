import type { AnswerType, Line, Word } from './types';
import { normalizeHanzi, normalizePinyin } from './text';
import { syllables, withMark, type Syllable } from './pinyin';

/** Tandai karakter `expected` yang ikut dalam LCS dengan `input`. */
export function lcsMark(expected: string, input: string): boolean[] {
  const n = expected.length;
  const m = input.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = expected[i] === input[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (expected[i] === input[j]) {
      ok[i] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return ok;
}

/** Satu huruf/karakter tampilan; ok = null untuk spasi/tanda baca. */
export interface CharMark {
  c: string;
  ok: boolean | null;
}

export interface ToneCheck {
  /** Suku kata yang hurufnya cocok (dasar penilaian nada). */
  total: number;
  wrong: number;
  /** Masukan tanpa nada sama sekali: nada tidak dinilai. */
  untoned: boolean;
  /** Contoh kesalahan: yang diketik → yang benar. */
  errors: { got: string; want: string; word: number }[];
}

export interface GradeResult {
  words: { word: Word; good: boolean; chars: CharMark[]; toneBad?: boolean }[];
  score: number;
  /** Skor huruf saja (tanpa nada), untuk perbandingan saat Wajib Nada. */
  base?: number;
  tones?: ToneCheck;
}

/** LCS atas daftar suku kata (dibandingkan dasarnya); pasangan indeks [expected, input]. */
function alignSyllables(a: string[], b: string[]): [number, number][] {
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) out.push([i++, j++]);
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return out;
}

/**
 * Periksa nada jawaban pinyin terhadap pinyin pelajaran (nada sitasi, tanpa sandhi).
 * Hanya suku kata yang hurufnya cocok yang dinilai nadanya. null bila pinyin tidak bisa dipecah.
 */
export function checkTones(words: Word[], input: string): ToneCheck | null {
  const want: (Syllable & { word: number })[] = [];
  for (let k = 0; k < words.length; k++) {
    const s = syllables(words[k][1] ?? '');
    if (!s) return null;
    s.forEach((x) => want.push({ ...x, word: k }));
  }
  const got = syllables(input);
  if (!got) return null;
  const untoned = got.every((g) => g.tone == null);
  const pairs = alignSyllables(
    want.map((w) => w.base),
    got.map((g) => g.base),
  );
  const errors: ToneCheck['errors'] = [];
  for (const [i, j] of pairs) {
    const w = want[i];
    const g = got[j];
    if (untoned || w.tone == null) continue;
    if (g.tone !== w.tone) errors.push({ got: withMark(g.base, g.tone) , want: withMark(w.base, w.tone), word: w.word });
  }
  return { total: pairs.length, wrong: errors.length, untoned, errors };
}

/**
 * Nilai jawaban dikte per kata. Pinyin dibandingkan tanpa nada dan spasi;
 * hanzi per karakter. Huruf berlebih mengurangi skor setengah poin per huruf.
 */
export function grade(line: Line, input: string, type: AnswerType, toneStrict = false): GradeResult {
  const isPy = type === 'py';
  const words: Word[] = line.bad ? [[line.zh, line.py]] : line.w.filter((x) => x.length > 1 && x[1]);
  const parts = words.map((x) => (isPy ? normalizePinyin(x[1]) : normalizeHanzi(x[0])));
  const expected = parts.join('');
  const given = isPy ? normalizePinyin(input) : normalizeHanzi(input);
  const ok = lcsMark(expected, given);
  let p = 0;
  const result: GradeResult['words'] = words.map((word, k) => {
    const len = parts[k].length;
    const good = len === 0 || ok.slice(p, p + len).every(Boolean);
    // Petakan tanda per huruf ke teks asli (pinyin bernada / hanzi) untuk diff visual.
    let q = p;
    const chars = Array.from(isPy ? word[1] : word[0]).map((c): CharMark => {
      const n = (isPy ? normalizePinyin(c) : normalizeHanzi(c)).length;
      if (!n) return { c, ok: null };
      const r = ok.slice(q, q + n).every(Boolean);
      q += n;
      return { c, ok: r };
    });
    p += len;
    return { word, good, chars };
  });
  const hit = ok.filter(Boolean).length;
  const extra = Math.max(0, given.length - hit);
  const score = expected.length ? Math.max(0, Math.round((100 * (hit - extra * 0.5)) / expected.length)) : 0;
  if (!isPy) return { words: result, score };

  // Nada: selalu dihitung sebagai umpan balik; hanya mengurangi skor bila Wajib Nada aktif.
  const tones = checkTones(words, input) ?? undefined;
  if (tones) for (const e of tones.errors) result[e.word].toneBad = true;
  if (!toneStrict || !tones) return { words: result, score, base: score, tones };
  const syl = words.reduce((n, w) => n + (syllables(w[1])?.length ?? 0), 0);
  // Wajib Nada: tanpa nada sama sekali = semua suku kata yang cocok dianggap salah nada.
  const wrong = tones.untoned ? tones.total : tones.wrong;
  const strict = syl ? Math.round(score * (1 - wrong / syl)) : score;
  if (tones.untoned) for (const r of result) r.toneBad = true;
  return { words: result, score: Math.max(0, strict), base: score, tones };
}
