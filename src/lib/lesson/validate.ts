import { z } from 'zod';
import type { Line, SourceType } from '../types';
import { core, toSeconds, youtubeId } from '../text';
import { LessonError, type LessonDraft } from './parse';

/*
 * Validasi impor (zod). Dipisah dari parse.ts agar zod hanya dimuat saat
 * mengimpor, bukan saat aplikasi dibuka.
 */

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

