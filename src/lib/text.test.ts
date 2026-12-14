import { describe, expect, it } from 'vitest';
import { formatClock, formatRate, formatTime, today, normalizeHanzi, normalizePinyin, toSeconds, youtubeId } from './text';

describe('toSeconds', () => {
  it.each([
    [12.4, 12.4],
    ['12.4', 12.4],
    ['1:05', 65],
    ['1:02:03', 3723],
    [null, null],
    ['', null],
    ['abc', null],
  ])('%s → %s', (input, out) => expect(toSeconds(input)).toBe(out));
});

describe('youtubeId', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/live/dQw4w9WgXcQ?feature=share', 'dQw4w9WgXcQ'],
    ['dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['<LINK, boleh dikosongkan>', null],
    ['', null],
  ])('%s', (url, id) => expect(youtubeId(url)).toBe(id));
});

describe('normalisasi', () => {
  it('pinyin tanpa nada, ü → v', () => {
    expect(normalizePinyin('Nǚrén lǜchá, gōngchǎng!')).toBe('nvrenlvchagongchang');
    expect(normalizePinyin('nu:ren')).toBe('nvren');
  });
  it('hanzi saja', () => expect(normalizeHanzi('你好，Jakarta 123！')).toBe('你好'));
  it('formatTime', () => expect(formatTime(65.9)).toBe('1:05'));
});

describe('formatClock', () => {
  it.each([
    [0, '00:00'],
    [65.9, '01:05'],
    [600, '10:00'],
    [3725, '1:02:05'],
    [-3, '00:00'],
    [null, '00:00'],
    [Number.NaN, '00:00'],
  ])('%s → %s', (t, out) => expect(formatClock(t)).toBe(out));
});

describe('today', () => {
  it('tanggal lokal YYYY-MM-DD', () => expect(today(new Date(2026, 0, 5))).toBe('2026-01-05'));
});

describe('formatRate', () => {
  it.each([
    [0.75, '0.75×'],
    [0.9, '0.9×'],
    [1, '1.0×'],
    [1.15, '1.15×'],
  ])('%s → %s', (r, out) => expect(formatRate(r)).toBe(out));
});
