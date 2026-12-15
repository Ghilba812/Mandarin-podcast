import { describe, expect, it } from 'vitest';
import { indexEntries, numberedToMarked, parseLine, shortDefs } from './cedict';

describe('CC-CEDICT', () => {
  it('pinyin angka → bertanda', () => {
    expect(numberedToMarked('ni3 hao3')).toBe('nǐ hǎo');
    expect(numberedToMarked('lu:4 se4')).toBe('lǜ sè');
    expect(numberedToMarked('Bei3 jing1')).toBe('Běi jīng');
    expect(numberedToMarked('ma5')).toBe('ma');
    expect(numberedToMarked('A A')).toBe('A A');
  });
  it('baris entri, komentar, rusak', () => {
    expect(parseLine('你好 你好 [ni3 hao3] /hello/hi/')).toEqual({ t: '你好', s: '你好', py: 'nǐ hǎo', d: ['hello', 'hi'] });
    expect(parseLine('# CC-CEDICT')).toBeNull();
    expect(parseLine('rusak')).toBeNull();
    expect(parseLine('綠色 绿色 [lu:4 se4] /green/')?.s).toBe('绿色');
  });
  it('indeks: sederhana dan tradisional', () => {
    const e = parseLine('綠色 绿色 [lu:4 se4] /green/')!;
    const m = indexEntries([e]);
    expect(m.get('绿色')).toEqual([e]);
    expect(m.get('綠色')).toEqual([e]);
  });
  it('arti ringkas membuang rujukan', () => {
    expect(shortDefs({ t: '', s: '', py: '', d: ['CL:個|个[ge4]', 'factory', 'see also 工場'] })).toEqual(['factory']);
  });
});
