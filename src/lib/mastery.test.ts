import { describe, expect, it } from 'vitest';
import { markOnSave, masteryOf, pinyinVisible, setMark } from './mastery';

describe('status penguasaan', () => {
  it('kata yang belum ditandai = baru', () => expect(masteryOf({}, '茶')).toBe('baru'));

  it('setMark menyimpan belajar/hafal dan menghapus saat kembali ke baru', () => {
    const a = setMark({}, '茶', 'hafal');
    expect(a).toEqual({ 茶: 'hafal' });
    expect(setMark(a, '茶', 'baru')).toEqual({});
    expect(a).toEqual({ 茶: 'hafal' }); // input tidak berubah
  });

  it('menyimpan ke Bank Kata menaikkan kata baru ke belajar, kata hafal tetap', () => {
    expect(markOnSave({}, '茶')).toEqual({ 茶: 'belajar' });
    const hafal = { 茶: 'hafal' as const };
    expect(markOnSave(hafal, '茶')).toBe(hafal);
  });
});

describe('pinyinVisible', () => {
  it.each([
    ['off', 'baru', false],
    ['off', 'hafal', false],
    ['all', 'hafal', true],
    ['new', 'baru', true],
    ['new', 'belajar', true],
    ['new', 'hafal', false],
  ] as const)('%s + %s → %s', (mode, m, out) => expect(pinyinVisible(mode, m)).toBe(out));
});
