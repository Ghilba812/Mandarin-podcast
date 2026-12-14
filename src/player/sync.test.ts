import { describe, expect, it } from 'vitest';
import { isControlled, locate } from './sync';

const lines = [{ s: 1 }, { s: 4 }, { s: 9 }, { s: 15 }];

describe('locate', () => {
  it.each([
    [0, -1],
    [1, 0],
    [3.9, 0],
    [4, 1],
    [14.9, 2],
    [99, 3],
  ])('t=%s → %s', (t, i) => expect(locate(lines, t)).toBe(i));
});

describe('isControlled', () => {
  const base = { mode: 'baca', rep: 1, gap: 0, pauseEach: false };
  it('baca biasa mengikuti video', () => expect(isControlled(base)).toBe(false));
  it('tulis, ulang, jeda, berhenti = terkendali', () => {
    expect(isControlled({ ...base, mode: 'tulis' })).toBe(true);
    expect(isControlled({ ...base, rep: 2 })).toBe(true);
    expect(isControlled({ ...base, gap: 1 })).toBe(true);
    expect(isControlled({ ...base, pauseEach: true })).toBe(true);
  });
  it('loop kalimat = terkendali', () => {
    expect(isControlled({ ...base, loop: true })).toBe(true);
    expect(isControlled({ ...base, loop: false })).toBe(false);
  });
});
