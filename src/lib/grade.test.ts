import { describe, expect, it } from 'vitest';
import { grade, lcsMark } from './grade';
import { BUILTIN_LESSONS } from './lesson/builtin';
import type { Line } from './types';

const line: Line = BUILTIN_LESSONS[1].lines[0]; // 上个星期，我和同事去了一家工厂。

describe('lcsMark', () => {
  it('menandai karakter yang cocok', () => expect(lcsMark('abc', 'ac')).toEqual([true, false, true]));
});

describe('grade pinyin', () => {
  it('jawaban benar tanpa nada dan spasi = 100', () => {
    expect(grade(line, 'shanggexingqiwohetongshiqulieyijiagongchang'.replace('lie', 'le'), 'py').score).toBe(100);
  });
  it('kata yang hilang/salah ditandai', () => {
    const r = grade(line, 'shang ge xingqi wo tongsi', 'py');
    const bad = r.words.filter((w) => !w.good).map((w) => w.word[0]);
    expect(bad).toContain('和');
    expect(bad).toContain('同事');
    expect(r.score).toBeLessThan(60);
  });
  it('menerima pinyin bernada', () => {
    expect(grade(line, 'shàng ge xīngqī, wǒ hé tóngshì qù le yì jiā gōngchǎng', 'py').score).toBe(100);
  });
});

describe('grade hanzi', () => {
  it('per karakter, tanda baca diabaikan', () => {
    expect(grade(line, '上个星期我和同事去了一家工厂', 'hz').score).toBe(100);
    const r = grade(line, '上个星期我和同事去了一家工场', 'hz');
    expect(r.words.find((w) => w.word[0] === '工厂')?.good).toBe(false);
  });
});

describe('diff per huruf', () => {
  it('pinyin: huruf bernada asli dipetakan ke benar/salah', () => {
    const r = grade(line, 'shang ge xingqi wo he tongsi', 'py');
    const ts = r.words.find((w) => w.word[0] === '同事')!;
    expect(ts.chars.map((c) => c.c).join('')).toBe('tóngshì');
    // "tongsi": huruf h hilang
    expect(ts.chars.filter((c) => c.ok === false).map((c) => c.c)).toEqual(['h']);
  });
  it('hanzi: karakter salah saja yang merah', () => {
    const r = grade(line, '上个星期我和同事去了一家工场', 'hz');
    const gc = r.words.find((w) => w.word[0] === '工厂')!;
    expect(gc.chars).toEqual([
      { c: '工', ok: true },
      { c: '厂', ok: false },
    ]);
  });
  it('spasi di pinyin netral', () => {
    const l: Line = { ...line, w: [['很多', 'hěn duō', 'banyak']], zh: '很多', bad: false };
    const r = grade(l, 'hen duo', 'py');
    expect(r.words[0].chars.find((c) => c.c === ' ')?.ok).toBeNull();
    expect(r.score).toBe(100);
  });
});
