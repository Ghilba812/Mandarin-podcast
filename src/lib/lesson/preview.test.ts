import { describe, expect, it } from 'vitest';
import { normalizeLesson } from './validate';
import { previewDraft } from './preview';

const raw = (lines: unknown[], extra = {}) => ({ title: 'Tes', source: { type: 'youtube', url: 'https://youtu.be/abcdefghijk' }, lines, ...extra });

describe('previewDraft', () => {
  it('melaporkan kalimat tanpa terjemahan, tanpa timestamp, dan aksara tradisional', () => {
    const d = normalizeLesson(
      raw([
        { zh: '這是我們的時間。', py: 'zhè shì wǒmen de shíjiān', tr: '', w: [['這', 'zhè', 'ini'], ['是', 'shì', 'adalah'], ['我們', 'wǒmen', 'kami'], ['的', 'de', ''], ['時間', 'shíjiān', 'waktu']] },
      ]),
      '',
    );
    const p = previewDraft(d, [], true);
    expect(p.lines).toBe(1);
    expect(p.noTr).toEqual([0]);
    expect(p.script.kind).toBe('tradisional');
    expect(p.warnings[0]).toContain('tradisional');
    expect(p.warnings.some((w) => w.includes('Tidak ada timestamp'))).toBe(true);
  });
  it('timestamp mundur dilaporkan; judul sama → digabung', () => {
    const d = normalizeLesson(
      raw([
        { s: 5, zh: '你好。', py: 'nǐ hǎo', tr: 'Halo.', w: [['你好', 'nǐhǎo', 'halo']] },
        { s: 2, zh: '谢谢。', py: 'xièxie', tr: 'Terima kasih.', w: [['谢谢', 'xièxie', 'terima kasih']] },
      ]),
      '',
    );
    const p = previewDraft(d, [{ title: 'Tes' }], true);
    expect(p.timeIssues).toEqual([1]);
    expect(p.mergeInto).toBe('Tes');
    expect(previewDraft(d, [{ title: 'Tes' }], false).mergeInto).toBeNull();
  });
});
