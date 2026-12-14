import type { AnswerType, Line, Word } from './types';
import { normalizeHanzi, normalizePinyin } from './text';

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

export interface GradeResult {
  words: { word: Word; good: boolean; chars: CharMark[] }[];
  score: number;
}

/**
 * Nilai jawaban dikte per kata. Pinyin dibandingkan tanpa nada dan spasi;
 * hanzi per karakter. Huruf berlebih mengurangi skor setengah poin per huruf.
 */
export function grade(line: Line, input: string, type: AnswerType): GradeResult {
  const isPy = type === 'py';
  const words: Word[] = line.bad ? [[line.zh, line.py]] : line.w.filter((x) => x.length > 1 && x[1]);
  const parts = words.map((x) => (isPy ? normalizePinyin(x[1]) : normalizeHanzi(x[0])));
  const expected = parts.join('');
  const given = isPy ? normalizePinyin(input) : normalizeHanzi(input);
  const ok = lcsMark(expected, given);
  let p = 0;
  const result = words.map((word, k) => {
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
  return { words: result, score };
}
