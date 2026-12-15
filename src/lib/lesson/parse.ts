import type { Lesson, Line } from '../types';

export class LessonError extends Error {}

export type LessonDraft = Omit<Lesson, 'id'>;

/**
 * Ambil objek JSON dari teks tempelan Gemini: membuang ```json, teks pembuka,
 * dan kata "LANJUT" di akhir.
 */
export function extractJson(text: string): unknown {
  const t = String(text).replace(/```(?:json)?/gi, '').trim();
  const a = t.indexOf('{');
  const b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new LessonError('Tidak menemukan JSON. Pastikan teks diawali { dan diakhiri }.');
  try {
    return JSON.parse(t.slice(a, b + 1));
  } catch (e) {
    throw new LessonError(
      `JSON tidak valid: ${(e as Error).message}\nBiasanya karena jawaban Gemini terpotong. Minta ulang bagian itu dengan maksimal 60 kalimat.`,
    );
  }
}

/** Isi `e` yang kosong dan tandai timestamp yang mundur. Tidak mengubah input. */
export function finishLines<T extends { lines: Line[] }>(lesson: T): T {
  const ls = lesson.lines.map((l) => ({ ...l }));
  ls.forEach((l, i) => {
    if (l.s != null && l.e == null) {
      const next = ls.slice(i + 1).find((x) => x.s != null);
      l.e = next ? next.s : l.s + Math.max(2, l.zh.length * 0.28);
    }
  });
  ls.forEach((l, i) => {
    const prev = ls[i - 1];
    l.back = !!prev && l.s != null && prev.s != null && l.s < prev.s;
  });
  return { ...lesson, lines: ls };
}

/** Ada kalimat bertimestamp (bisa disinkronkan dengan media). */
export const hasTimes = (lines: Pick<Line, 's'>[]): boolean => lines.some((l) => l.s != null);

/** Pelajaran punya timestamp yang bisa disinkronkan dengan media. */
export function isTimed(lesson: Pick<Lesson, 'source' | 'lines'>): boolean {
  return lesson.source.type !== 'tts' && hasTimes(lesson.lines);
}

/** Gabungkan bagian lanjutan ke pelajaran yang sudah ada (judul sama). */
export function mergeLesson(existing: Lesson, incoming: LessonDraft, replaceSource: boolean) {
  const seen = new Set(existing.lines.map((l) => `${l.zh}|${l.s}`));
  const added = incoming.lines.filter((l) => !seen.has(`${l.zh}|${l.s}`));
  let lines = existing.lines.concat(added);
  if (lines.every((l) => l.s != null)) lines = [...lines].sort((a, b) => (a.s as number) - (b.s as number));
  const lesson: Lesson = { ...existing, lines, source: replaceSource ? incoming.source : existing.source };
  return { lesson, added: added.length };
}

/** Hapus field turunan sebelum disimpan. */
export function toStored(lesson: Lesson): Lesson {
  return { ...lesson, lines: lesson.lines.map(({ back: _back, ...l }) => l) };
}
