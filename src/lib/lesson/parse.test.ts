import { describe, expect, it } from 'vitest';
import { extractJson, finishLines, isTimed, LessonError, mergeLesson } from './parse';
import { normalizeLesson } from './validate';
import { BUILTIN_LESSONS } from './builtin';
import type { Lesson } from '../types';

const raw = {
  v: 1,
  title: 'Tes',
  source: { type: 'youtube', url: 'https://youtu.be/dQw4w9WgXcQ' },
  lines: [
    { s: '0:01', zh: '工厂很干净。', py: 'gōngchǎng hěn gānjìng.', tr: 'Pabriknya bersih.', w: [['工厂', 'gōngchǎng', 'pabrik'], ['很', 'hěn', 'sangat'], ['干净', 'gānjìng', 'bersih'], ['。']] },
    { s: 3.5, zh: '我们去看看吧。', py: 'wǒmen qù kànkan ba.', tr: 'Ayo kita lihat.', w: [['我们', 'wǒmen', 'kami'], ['去', 'qù', 'pergi'], ['看看', 'kànkan', 'lihat'], ['吧', 'ba', '(ajakan)']] },
    { s: 2, zh: '好。', py: 'hǎo', tr: 'Baik.', w: [['好', 'hǎo', 'baik']] },
  ],
};

describe('extractJson', () => {
  it('membuang pagar kode, teks pembuka, dan LANJUT', () => {
    const text = 'Ini hasilnya:\n```json\n' + JSON.stringify(raw) + '\n```\nLANJUT';
    expect((extractJson(text) as { title: string }).title).toBe('Tes');
  });
  it('JSON terpotong memberi pesan yang jelas', () => {
    expect(() => extractJson('{"title":"x","lines":[{')).toThrow(LessonError);
  });
});

describe('normalizeLesson', () => {
  it('group opsional: angka atau teks angka; selain itu diabaikan', () => {
    const lines = raw.lines.map((l, i) => ({ ...l, group: [0, '1', 'x'][i] }));
    const l = normalizeLesson({ ...raw, lines });
    expect(l.lines.map((x) => x.group)).toEqual([0, 1, undefined]);
    expect('group' in normalizeLesson(raw).lines[0]).toBe(false);
  });
  it('bawaan punya group 0 (bisa per paragraf)', () => {
    expect(BUILTIN_LESSONS.every((b) => b.lines.every((x) => x.group === 0))).toBe(true);
  });
  it('mengubah waktu, menerima tanda baca yang hilang di w', () => {
    const l = normalizeLesson(raw);
    expect(l.lines[0].s).toBe(1);
    expect(l.lines.every((x) => !x.bad)).toBe(true); // "。" di kalimat 2 & 3 tidak ada di w → tetap cocok
  });
  it('menandai kalimat yang pecahan katanya tidak cocok', () => {
    const r = structuredClone(raw);
    r.lines[1].w = [['我们', 'wǒmen', 'kami']];
    expect(normalizeLesson(r).lines[1].bad).toBe(true);
  });
  it('link kolom menimpa link di JSON', () => {
    const r = { ...raw, source: { type: 'youtube', url: '<LINK>' } };
    expect(() => normalizeLesson(r)).toThrow(/Link YouTube/);
    expect(normalizeLesson(r, 'https://youtu.be/aaaaaaaaaaa').source.url).toBe('https://youtu.be/aaaaaaaaaaa');
  });
  it('menolak link kolom yang tidak valid', () => {
    expect(() => normalizeLesson(raw, 'https://example.com')).toThrow(/tidak dikenali/);
  });
  it('lines kosong ditolak', () => {
    expect(() => normalizeLesson({ title: 'x', lines: [] })).toThrow(/lines/);
  });
});

describe('finishLines', () => {
  it('mengisi e dari s berikutnya dan menandai timestamp mundur', () => {
    const l = finishLines(normalizeLesson(raw));
    expect(l.lines[0].e).toBe(3.5);
    expect(l.lines[2].back).toBe(true);
  });
});

describe('isTimed', () => {
  it('TTS tidak pernah tersinkron', () => expect(isTimed(BUILTIN_LESSONS[0])).toBe(false));
  it('YouTube dengan s tersinkron', () => expect(isTimed(normalizeLesson(raw))).toBe(true));
});

describe('mergeLesson', () => {
  it('menambah kalimat baru saja dan mengurutkan', () => {
    const a = { ...normalizeLesson({ ...raw, lines: raw.lines.slice(0, 1) }), id: 'L1' } as Lesson;
    const { lesson, added } = mergeLesson(a, normalizeLesson(raw), false);
    expect(added).toBe(2);
    expect(lesson.lines.map((x) => x.s)).toEqual([1, 2, 3.5]);
  });
});

describe('BUILTIN_LESSONS', () => {
  it('semua kalimat bawaan valid', () => {
    expect(BUILTIN_LESSONS).toHaveLength(5);
    for (const l of BUILTIN_LESSONS)
      for (const x of l.lines) expect(x.w.map((w) => w[0]).join('')).toBe(x.zh);
  });
});
