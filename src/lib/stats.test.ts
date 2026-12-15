import { describe, expect, it } from 'vitest';
import { accuracy, completion, masteredCount, pct } from './stats';
import { ttsRate } from './tts';
import { dueCount, nextDue } from './vocab';

describe('statistik', () => {
  it('completion dibatasi 0–1', () => {
    expect(completion({ i: 4 }, 10)).toBe(0.5);
    expect(completion({ i: 30 }, 10)).toBe(1);
    expect(completion(undefined, 10)).toBe(0);
    expect(completion({ i: 0 }, 0)).toBe(0);
  });
  it('masteredCount: skor ≥ 80, abaikan indeks di luar pelajaran', () => {
    expect(masteredCount({ 0: 80, 1: 79, 2: 100, 9: 100 }, 5)).toBe(2);
    expect(masteredCount(undefined, 5)).toBe(0);
  });
  it('accuracy', () => {
    expect(accuracy([])).toBeNull();
    expect(accuracy([100, 50, 76])).toBe(75);
  });
  it('pct', () => expect(pct(0.426)).toBe('43%'));
});

describe('ttsRate', () => {
  it.each([
    [1, 0.9],
    [0.75, 0.68],
    [1.25, 1.13],
    [0.3, 0.5],
    [Number.NaN, 0.9],
  ])('%s → %s', (r, out) => expect(ttsRate(r)).toBe(out));
});

describe('jatuh tempo', () => {
  const items = [{ due: '2026-12-10' }, { due: '2026-12-15' }, { due: '2026-12-20' }, { due: '2026-12-18' }];
  it('dueCount', () => expect(dueCount(items, '2026-12-15')).toBe(2));
  it('nextDue = tanggal terdekat setelah hari ini', () => {
    expect(nextDue(items, '2026-12-15')).toBe('2026-12-18');
    expect(nextDue(items, '2026-12-30')).toBeNull();
  });
});

describe('antrean ulang dikte', () => {
  it('skor < 80, terendah dulu, seri menurut urutan', async () => {
    const { retryQueue, nextInQueue } = await import('./stats');
    const q = retryQueue({ 0: 90, 1: 40, 2: 79, 3: 40, 9: 10 }, 5);
    expect(q).toEqual([1, 3, 2]);
    expect(nextInQueue(q, 1)).toBe(3);
    expect(nextInQueue([1], 1)).toBeNull();
    expect(retryQueue(undefined, 5)).toEqual([]);
  });
});
