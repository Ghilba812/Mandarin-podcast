import { describe, expect, it } from 'vitest';
import type { Line } from '../types';
import { checkDraft, fromDraft, mergeWords, splitChars, toDraft } from './edit';

const line: Line = { s: 1, e: 2, group: 3, zh: '你好吗？', py: 'nǐ hǎo ma', tr: 'Apa kabar?', w: [['你好', 'nǐhǎo', 'halo'], ['吗', 'ma'], ['？']] };

describe('edit kalimat', () => {
  it('draf bolak-balik mempertahankan s/e/group', () => {
    const l = fromDraft(line, toDraft(line));
    expect(l).toMatchObject({ s: 1, e: 2, group: 3, zh: '你好吗？', bad: false });
    expect(l.w).toEqual([['你好', 'nǐhǎo', 'halo'], ['吗', 'ma'], ['？']]);
  });
  it('pecahan tidak cocok → bad + pesan, tidak memblokir', () => {
    const d = { ...toDraft(line), zh: '你好呢？' };
    const c = checkDraft(d);
    expect(c.bad).toBe(true);
    expect(c.blocking).toBe(false);
    expect(c.issues[0]).toContain('tidak sama');
  });
  it('hanzi kosong memblokir', () => {
    expect(checkDraft({ ...toDraft(line), zh: ' ' }).blocking).toBe(true);
  });
  it('kata tanpa pinyin dan pinyin aneh diperingatkan', () => {
    const d = toDraft(line);
    d.w[0][1] = '';
    d.w[1][1] = 'xyz';
    const c = checkDraft(d);
    expect(c.issues.join(' ')).toContain('tanpa pinyin: 你好');
    expect(c.issues.join(' ')).toContain('tidak dikenali: 吗 (xyz)');
  });
  it('gabung dan pecah per karakter', () => {
    expect(mergeWords([['你', 'nǐ', 'kamu'], ['好', 'hǎo', 'baik']], 0)).toEqual([['你好', 'nǐhǎo', 'kamu, baik']]);
    expect(splitChars('你 好')).toEqual([['你', '', ''], ['好', '', '']]);
  });
  it('catatan kosong dihapus', () => {
    expect('note' in fromDraft({ ...line, note: 'x' }, { ...toDraft(line), note: '' })).toBe(false);
  });
});
