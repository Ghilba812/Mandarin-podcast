import { describe, expect, it } from 'vitest';
import { migrateSettings } from './settings';

describe('migrateSettings', () => {
  it('v1: showPy false → pinyin off; showVideo → videoOpen', () => {
    expect(migrateSettings({ showPy: false, showVideo: false, rate: 1.25 }, 1)).toEqual({
      pinyin: 'off',
      videoOpen: false,
      rate: 1.25,
    });
  });
  it('v1: showPy true → pinyin bawaan (semua)', () => {
    expect(migrateSettings({ showPy: true }, 1)).toEqual({});
  });
  it('v2 dibiarkan', () => {
    const v2 = { pinyin: 'new' };
    expect(migrateSettings(v2, 2)).toBe(v2);
  });
});

describe('pickSettings (pulihkan dari cadangan)', () => {
  it('hanya kunci dikenal dengan tipe sama', async () => {
    const { pickSettings } = await import('./settings');
    expect(pickSettings({ rate: 0.9, theme: 'dark', pinyin: 5, hacker: true, last: 'L1' })).toEqual({ rate: 0.9, theme: 'dark', last: 'L1' });
  });
});
