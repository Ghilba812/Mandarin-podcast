import { describe, expect, it } from 'vitest';
import { syllables, withMark } from './pinyin';
import { sandhi, wordSandhi } from './sandhi';
import { checkTones, grade } from './grade';
import type { Line } from './types';

const s = (x: string) => syllables(x)?.map((y) => `${y.base}${y.tone ?? ''}`).join(' ');

describe('syllables', () => {
  it('diakritik, angka, netral', () => {
    expect(s('nǐ hǎo')).toBe('ni3 hao3');
    expect(s('ni3hao3')).toBe('ni3 hao3');
    expect(s('nǐhǎo ma')).toBe('ni3 hao3 ma5');
    expect(s('ma5 ma0')).toBe('ma5 ma5');
  });
  it('tanpa nada → null (tidak dinilai)', () => {
    expect(s('nihao')).toBe('ni hao');
  });
  it('ü / v / u:', () => {
    expect(s('lǜ')).toBe('lv4');
    expect(s('lv4')).toBe('lv4');
    expect(s('lu:4')).toBe('lv4');
    expect(s('nǚ')).toBe('nv3');
  });
  it('pemecahan paling sedikit suku kata; apostrof memisah', () => {
    expect(s('xian')).toBe('xian');
    expect(s("xi'an")).toBe('xi an');
    expect(s('zhongguoren')).toBe('zhong guo ren');
    expect(s('Shǒudū')).toBe('shou3 du1');
  });
  it('erhua', () => {
    expect(s('yìdiǎnr')).toBe('yi4 dianr3');
  });
  it('bukan pinyin → null', () => {
    expect(syllables('hello')).toBeNull();
  });
  it('withMark', () => {
    expect(withMark('hao', 3)).toBe('hǎo');
    expect(withMark('gui', 4)).toBe('guì');
    expect(withMark('liu', 2)).toBe('liú');
    expect(withMark('lv', 4)).toBe('lǜ');
    expect(withMark('ma', 5)).toBe('ma');
  });
});

describe('sandhi', () => {
  const syl = (x: string) => syllables(x)!;
  it('3-3 → 2-3', () => {
    expect(sandhi(syl('nǐ hǎo'))).toEqual([{ at: 0, from: 'nǐ', to: 'ní', rule: '3-3' }]);
  });
  it('一 dan 不', () => {
    expect(sandhi(syl('yī gè')).map((h) => h.to)).toEqual(['yí']);
    expect(sandhi(syl('yī tiān')).map((h) => h.to)).toEqual(['yì']);
    expect(sandhi(syl('bù shì')).map((h) => h.to)).toEqual(['bú']);
    expect(sandhi(syl('bù hǎo'))).toEqual([]);
  });
  it('一 bukan 衣: hanzi lain tidak diubah', () => {
    expect(sandhi([{ base: 'yi', tone: 1, hz: '衣' }, { base: 'fu', tone: 5 }])).toEqual([]);
  });
  it('per kata, dengan konteks kata berikutnya', () => {
    const words: [string, string][] = [['我', 'wǒ'], ['也', 'yě'], ['很', 'hěn'], ['好', 'hǎo']];
    expect(wordSandhi(words, 0)?.read).toBe('wó');
    expect(wordSandhi(words, 1)).toBeNull(); // pasangan berikutnya: 很好
    expect(wordSandhi(words, 2)?.read).toBe('hén');
    expect(wordSandhi([['一', 'yī'], ['个', 'gè']], 0)?.read).toBe('yí');
  });
});

const line: Line = {
  zh: '你好吗',
  py: 'nǐ hǎo ma',
  tr: '',
  w: [['你好', 'nǐhǎo', 'halo'], ['吗', 'ma', '']],
  s: 0,
  e: 1,
};

describe('nada di mode Tulis', () => {
  it('nada benar', () => {
    const t = checkTones(line.w, 'ni3 hao3 ma')!;
    expect(t.wrong).toBe(0);
    expect(t.total).toBe(3);
  });
  it('nada salah dicatat per suku kata', () => {
    const t = checkTones(line.w, 'nǐ háo ma')!;
    expect(t.errors).toEqual([{ got: 'háo', want: 'hǎo', word: 0 }]);
  });
  it('mode biasa: nada salah tidak mengurangi skor', () => {
    const r = grade(line, 'ni2 hao2 ma', 'py');
    expect(r.score).toBe(100);
    expect(r.tones?.wrong).toBe(2);
    expect(r.words[0].toneBad).toBe(true);
  });
  it('Wajib Nada: skor dikurangi proporsional', () => {
    const r = grade(line, 'nǐ háo ma', 'py', true);
    expect(r.base).toBe(100);
    expect(r.score).toBe(67);
  });
  it('Wajib Nada: tanpa nada = semua suku kata salah nada', () => {
    const r = grade(line, 'nihaoma', 'py', true);
    expect(r.tones?.untoned).toBe(true);
    expect(r.score).toBe(0);
  });
  it('angka atau diakritik sama-sama diterima', () => {
    expect(grade(line, 'ni3hao3ma5', 'py', true).score).toBe(100);
    expect(grade(line, 'nǐhǎoma', 'py', true).score).toBe(100);
  });
});
