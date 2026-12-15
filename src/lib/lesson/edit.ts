import type { Lesson, Line, Word } from '../types';
import { core } from '../text';
import { syllables } from '../pinyin';

/** Draf suntingan satu kalimat (bentuk formulir). */
export interface LineDraft {
  zh: string;
  py: string;
  tr: string;
  note: string;
  /** [hanzi, pinyin, arti] per kata. */
  w: [string, string, string][];
}

export const toDraft = (l: Line): LineDraft => ({
  zh: l.zh,
  py: l.py,
  tr: l.tr,
  note: l.note ?? '',
  w: l.w.map((x) => [x[0] ?? '', x[1] ?? '', x[2] ?? ''] as [string, string, string]),
});

export interface LineCheck {
  /** Gabungan kata ≠ hanzi kalimat → arti per kata tidak ditampilkan. */
  bad: boolean;
  /** Masalah yang perlu dilihat pengguna (tidak menghalangi simpan, kecuali `blocking`). */
  issues: string[];
  blocking: boolean;
}

/** Periksa draf. Hanzi kosong memblokir; sisanya peringatan. */
export function checkDraft(d: LineDraft): LineCheck {
  const issues: string[] = [];
  const zh = d.zh.trim();
  if (!zh) return { bad: true, issues: ['Hanzi kalimat kosong.'], blocking: true };
  const words = d.w.filter((x) => x[0].trim());
  const joined = core(words.map((x) => x[0].trim()).join(''));
  const bad = !words.length || joined !== core(zh);
  if (!words.length) issues.push('Belum ada pecahan kata; arti per kata tidak akan tampil.');
  else if (bad) issues.push(`Gabungan kata "${joined}" tidak sama dengan kalimat "${core(zh)}"; arti per kata tidak akan tampil.`);
  const noPy = words.filter((x) => /\p{Script=Han}/u.test(x[0]) && !x[1].trim()).map((x) => x[0]);
  if (noPy.length) issues.push(`Kata tanpa pinyin: ${noPy.slice(0, 5).join(', ')}.`);
  const oddPy = words.filter((x) => x[1].trim() && !syllables(x[1])).map((x) => `${x[0]} (${x[1]})`);
  if (oddPy.length) issues.push(`Pinyin tidak dikenali: ${oddPy.slice(0, 4).join(', ')}.`);
  return { bad, issues, blocking: false };
}

/** Draf → Line, mempertahankan s/e/group dan menghitung ulang `bad`. Kata kosong dibuang. */
export function fromDraft(base: Line, d: LineDraft): Line {
  const w: Word[] = d.w
    .map(([h, p, a]) => [h.trim(), p.trim(), a.trim()] as Word)
    .filter((x) => x[0])
    .map((x) => (x[2] ? x : x[1] ? [x[0], x[1]] : /\p{Script=Han}/u.test(x[0]) ? [x[0], ''] : [x[0]]) as Word);
  const line: Line = { ...base, zh: d.zh.trim(), py: d.py.trim(), tr: d.tr.trim(), w, bad: checkDraft(d).bad };
  if (d.note.trim()) line.note = d.note.trim();
  else delete line.note;
  return line;
}

/** Pecahan kata otomatis: satu karakter per kata (titik awal bila kalimat belum punya pecahan). */
export function splitChars(zh: string): [string, string, string][] {
  return Array.from(zh)
    .filter((c) => c.trim())
    .map((c) => [c, '', ''] as [string, string, string]);
}

/** Gabungkan kata k dengan k+1 (hanzi dan pinyin disambung, arti dipisah koma). */
export function mergeWords(w: LineDraft['w'], k: number): LineDraft['w'] {
  if (k < 0 || k >= w.length - 1) return w;
  const [a, b] = [w[k], w[k + 1]];
  const merged: [string, string, string] = [a[0] + b[0], (a[1] + b[1]).trim(), [a[2], b[2]].filter(Boolean).join(', ')];
  return [...w.slice(0, k), merged, ...w.slice(k + 2)];
}

/** Ganti satu kalimat pelajaran; kembalikan pelajaran baru (tidak mengubah yang lama). */
export function replaceLine(lesson: Lesson, i: number, line: Line): Lesson {
  return { ...lesson, lines: lesson.lines.map((l, k) => (k === i ? line : l)) };
}
