import { describe, expect, it } from 'vitest';
import { addDays, filterVocab, INTERVALS, isDue, makeVocab, review, studyDeck, toCsv, type VocabItem } from './vocab';

const src = { lesson: { id: 'L1', title: 'Pabrik' }, line: 3, zh: '工厂很干净。', tr: 'Pabriknya bersih.', s: 65.25 };
const item = (over: Partial<VocabItem> = {}): VocabItem => ({ ...makeVocab(['工厂', 'gōngchǎng', 'pabrik'], src, '2026-12-15', 1000), ...over });

describe('addDays', () => {
  it('melewati akhir bulan dan tahun', () => {
    expect(addDays('2026-12-15', 1)).toBe('2026-12-16');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-02-27', 3)).toBe('2027-03-02');
  });
});

describe('makeVocab', () => {
  it('menyimpan kata, kalimat, dan detik asal; langsung jatuh tempo', () => {
    expect(item()).toEqual({
      hz: '工厂',
      py: 'gōngchǎng',
      tr: 'pabrik',
      zh: '工厂很干净。',
      ztr: 'Pabriknya bersih.',
      lesson: 'L1',
      title: 'Pabrik',
      line: 3,
      s: 65.25,
      added: 1000,
      box: 0,
      due: '2026-12-15',
    });
  });
  it('kata tanpa pinyin/arti tidak error', () => {
    const v = makeVocab(['好'], { ...src, s: null }, '2026-12-15');
    expect([v.py, v.tr, v.s]).toEqual(['', '', null]);
  });
});

describe('review (Leitner 1/3/7/14/30)', () => {
  it('ingat berturut-turut: jarak 1, 3, 7, 14, 30, 30 hari', () => {
    let v = item();
    const gaps: number[] = [];
    let day = '2026-12-15';
    for (let k = 0; k < 6; k++) {
      v = review(v, true, day);
      const d = (Date.parse(v.due) - Date.parse(day)) / 86400000;
      gaps.push(d);
      day = v.due;
    }
    expect(gaps).toEqual([...INTERVALS, 30]);
    expect(v.box).toBe(4);
  });
  it('lupa: kembali ke kotak 0, ulang besok', () => {
    const v = review(item({ box: 3 }), false, '2026-12-15');
    expect(v).toMatchObject({ box: 0, due: '2026-12-16' });
  });
  it('tidak mengubah input', () => {
    const v = item();
    review(v, true, '2026-12-15');
    expect(v.box).toBe(0);
  });
});

describe('studyDeck', () => {
  const a = item({ hz: 'A', due: '2026-12-10', added: 1 });
  const b = item({ hz: 'B', due: '2026-12-15', added: 2 });
  const c = item({ hz: 'C', due: '2026-12-20', added: 3 });
  it('hanya yang jatuh tempo, paling lama dulu', () => {
    expect(isDue(c, '2026-12-15')).toBe(false);
    expect(studyDeck([c, b, a], '2026-12-15')).toEqual({ cards: [a, b], due: true });
  });
  it('tidak ada yang jatuh tempo → semua kata, terbaru dulu', () => {
    const d = studyDeck([c, item({ hz: 'D', due: '2027-01-01', added: 9 })], '2026-12-15');
    expect(d.due).toBe(false);
    expect(d.cards.map((x) => x.hz)).toEqual(['D', 'C']);
  });
});

describe('toCsv', () => {
  it('BOM, header, kutip ganda di-escape, detik dibulatkan', () => {
    const csv = toCsv([item({ tr: 'pabrik "besar", luas' })]);
    expect(csv.startsWith('﻿')).toBe(true);
    const rows = csv.slice(1).split('\r\n');
    expect(rows[0]).toBe('"Hanzi","Pinyin","Arti","Kalimat","Arti kalimat","Pelajaran","Detik"');
    expect(rows[1]).toBe('"工厂","gōngchǎng","pabrik ""besar"", luas","工厂很干净。","Pabriknya bersih.","Pabrik","65.3"');
  });
  it('detik kosong untuk kalimat tanpa timestamp', () => {
    expect(toCsv([item({ s: null })]).endsWith(',""')).toBe(true);
  });
});

describe('filterVocab', () => {
  const a = item({ hz: '工厂', py: 'gōngchǎng', tr: 'pabrik' });
  const b = item({ hz: '绿茶', py: 'lǜchá', tr: 'teh hijau' });
  const marks = { 绿茶: 'hafal' as const };
  it('cari hanzi, arti, dan pinyin tanpa nada (ü = v)', () => {
    expect(filterVocab([a, b], '厂', 'all', {})).toEqual([a]);
    expect(filterVocab([a, b], 'HIJAU', 'all', {})).toEqual([b]);
    expect(filterVocab([a, b], 'lvcha', 'all', {})).toEqual([b]);
    expect(filterVocab([a, b], 'gong chang', 'all', {})).toEqual([a]);
  });
  it('saring status', () => {
    expect(filterVocab([a, b], '', 'hafal', marks)).toEqual([b]);
    expect(filterVocab([a, b], '', 'baru', marks)).toEqual([a]);
  });
});
