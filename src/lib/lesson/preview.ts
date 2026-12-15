import type { Lesson } from '../types';
import { detectScript, scriptWarning, type ScriptReport } from '../script';
import { issues } from '../timing';
import type { LessonDraft } from './parse';

export interface ImportPreview {
  title: string;
  lines: number;
  timed: number;
  /** Kalimat yang pecahan katanya tidak cocok dengan hanzi (ditandai !). */
  bad: number[];
  noTr: number[];
  /** Kata tanpa pinyin (jumlah). */
  noPy: number;
  /** Kalimat dengan masalah urutan/tumpang tindih timestamp. */
  timeIssues: number[];
  script: ScriptReport;
  /** Pelajaran yang akan digabung (judul sama), atau null = pelajaran baru. */
  mergeInto: string | null;
  /** Peringatan dalam bahasa pengguna, urut dari yang terpenting. */
  warnings: string[];
}

const list = (xs: number[]) => xs.slice(0, 6).map((i) => `#${i + 1}`).join(', ') + (xs.length > 6 ? ' …' : '');

/** Ringkasan sebelum menyimpan. Tidak mengubah apa pun; hanya membaca draf hasil validasi. */
export function previewDraft(d: LessonDraft, existing: Pick<Lesson, 'title' | 'builtin'>[], merge: boolean): ImportPreview {
  const idx = (f: (l: LessonDraft['lines'][number]) => boolean) => d.lines.flatMap((l, i) => (f(l) ? [i] : []));
  const bad = idx((l) => !!l.bad);
  const noTr = idx((l) => !l.tr.trim());
  const noPy = d.lines.reduce((n, l) => n + l.w.filter((w) => w.length > 1 && !w[1]).length, 0);
  const timed = d.lines.filter((l) => l.s != null).length;
  const timeIssues = timed ? [...new Set(issues(d.lines.map((l) => ({ s: l.s, e: l.e }))).filter((x) => x.kind !== 'kosong').map((x) => x.i))] : [];
  const script = detectScript(d.lines.map((l) => l.zh).join(''));
  const same = merge ? existing.find((l) => !l.builtin && l.title === d.title) : undefined;

  const warnings: string[] = [];
  const sw = scriptWarning(script);
  if (sw) warnings.push(sw);
  if (bad.length) warnings.push(`${bad.length} kalimat pecahan katanya tidak cocok dengan hanzi (${list(bad)}); arti per kata tidak ditampilkan di kalimat itu.`);
  if (timeIssues.length) warnings.push(`${timeIssues.length} kalimat timestamp-nya mundur atau tumpang tindih (${list(timeIssues)}). Bisa diperbaiki di Edit timestamp.`);
  if (d.source.type !== 'tts' && !timed) warnings.push('Tidak ada timestamp: teks tidak ikut bergerak dengan video. Pakai Sinkronkan atau Edit timestamp setelah impor.');
  else if (d.source.type !== 'tts' && timed < d.lines.length) warnings.push(`${d.lines.length - timed} kalimat belum bertimestamp.`);
  if (noTr.length) warnings.push(`${noTr.length} kalimat tanpa terjemahan (${list(noTr)}).`);
  if (noPy) warnings.push(`${noPy} kata tanpa pinyin.`);

  return { title: d.title, lines: d.lines.length, timed, bad, noTr, noPy, timeIssues, script, mergeInto: same ? same.title : null, warnings };
}
