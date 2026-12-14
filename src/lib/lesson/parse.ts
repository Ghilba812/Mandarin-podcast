import { z } from 'zod';
import type { Lesson, Line, SourceType } from '../types';
import { core, toSeconds, youtubeId } from '../text';

export class LessonError extends Error {}

const Time = z.union([z.number(), z.string(), z.null()]).optional();
const RawWord = z.union([z.array(z.union([z.string(), z.number(), z.null()])), z.string()]);
const RawLine = z.object({
  s: Time,
  e: Time,
  zh: z.string(),
  py: z.string().nullish(),
  tr: z.string().nullish(),
  note: z.string().nullish(),
  group: z.union([z.number(), z.string(), z.null()]).optional(),
  w: z.array(RawWord).nullish(),
});
const RawLesson = z.object({
  title: z.string().nullish(),
  level: z.string().nullish(),
  summary: z.string().nullish(),
  source: z
    .object({ type: z.string().nullish(), url: z.string().nullish(), name: z.string().nullish() })
    .nullish(),
  lines: z.array(RawLine).min(1),
});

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

function zodMessage(err: z.ZodError): string {
  const first = err.issues[0];
  const path = first.path.join('.');
  if (path === 'lines') return 'Field "lines" kosong atau tidak ada.';
  return `Format salah di "${path}": ${first.message}`;
}

/** Validasi + normalisasi objek mentah menjadi pelajaran. `linkOverride` menimpa source. */
export function normalizeLesson(raw: unknown, linkOverride?: string): LessonDraft {
  const parsed = RawLesson.safeParse(raw);
  if (!parsed.success) throw new LessonError(zodMessage(parsed.error));
  const r = parsed.data;

  let type: SourceType = (['youtube', 'file', 'tts'] as const).find((t) => t === r.source?.type) ?? 'youtube';
  let url = r.source?.url ?? '';
  if (linkOverride && linkOverride.trim()) {
    if (!youtubeId(linkOverride)) {
      throw new LessonError(
        'Link YouTube tidak dikenali. Contoh: https://www.youtube.com/watch?v=abc123XYZ_0 atau https://youtu.be/abc123XYZ_0',
      );
    }
    type = 'youtube';
    url = linkOverride.trim();
  }
  if (type === 'youtube' && !youtubeId(url)) {
    throw new LessonError('Link YouTube belum ada atau tidak dikenali. Isi kolom Link YouTube, lalu impor lagi.');
  }

  const lines: Line[] = r.lines
    .map((l) => {
      const zh = l.zh.trim();
      const w = (l.w ?? []).map((x) => (Array.isArray(x) ? x.map((v) => String(v ?? '')) : [String(x)]));
      const bad = !w.length || core(w.map((x) => x[0]).join('')) !== core(zh);
      const line: Line = {
        s: toSeconds(l.s),
        e: toSeconds(l.e),
        zh,
        py: l.py ?? '',
        tr: l.tr ?? '',
        w,
        bad,
      };
      if (l.note) line.note = l.note;
      const g = l.group == null || l.group === '' ? NaN : Number(l.group);
      if (Number.isFinite(g)) line.group = g;
      return line;
    })
    .filter((l) => l.zh);

  if (!lines.length) throw new LessonError('Semua kalimat kosong.');

  return {
    v: 1,
    title: (r.title ?? '').trim() || 'Tanpa judul',
    level: r.level ?? undefined,
    summary: r.summary ?? undefined,
    source: { type, url, name: r.source?.name ?? undefined },
    lines,
  };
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
