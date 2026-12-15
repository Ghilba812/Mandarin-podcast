import { describe, expect, it } from 'vitest';
import { effective, isControlled, locate } from './sync';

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
  it('tulis, ulang/jeda di Dengar, berhenti di Baca = terkendali', () => {
    expect(isControlled({ ...base, mode: 'tulis' })).toBe(true);
    expect(isControlled({ ...base, mode: 'dengar', rep: 2 })).toBe(true);
    expect(isControlled({ ...base, mode: 'dengar', gap: 1 })).toBe(true);
    expect(isControlled({ ...base, pauseEach: true })).toBe(true);
  });
  it('loop kalimat = terkendali di semua mode', () => {
    expect(isControlled({ ...base, loop: true })).toBe(true);
    expect(isControlled({ ...base, mode: 'dengar', loop: true })).toBe(true);
    expect(isControlled({ ...base, loop: false })).toBe(false);
  });
  it('pengaturan tersembunyi tidak bocor ke mode lain', () => {
    // "Berhenti tiap kalimat" (Baca) tidak menghentikan Dengar.
    expect(isControlled({ ...base, mode: 'dengar', pauseEach: true })).toBe(false);
    // Ulang/jeda (Dengar) tidak mengendalikan Baca.
    expect(isControlled({ ...base, rep: 3, gap: 2 })).toBe(false);
  });
});

describe('effective', () => {
  const s = { mode: 'dengar', rep: 3, gap: 2, pauseEach: true, sayTr: true, loop: false };
  it('Dengar: ulang, jeda, bacakan arti; tidak berhenti', () =>
    expect(effective(s)).toEqual({ rep: 3, gap: 2, shadow: false, sayTr: true, stop: false, loop: false }));
  it('Baca: hanya berhenti tiap kalimat', () =>
    expect(effective({ ...s, mode: 'baca' })).toEqual({ rep: 1, gap: 0, shadow: false, sayTr: false, stop: true, loop: false }));
  it('Tulis: selalu berhenti', () => expect(effective({ ...s, mode: 'tulis', pauseEach: false }).stop).toBe(true));
});

describe('shadowing', () => {
  it('Dengar + shadow: jeda = 1,2 × durasi kalimat (min 1 dtk), engine mengendalikan', async () => {
    const { effective, isControlled, lineDur } = await import('./sync');
    const s = { mode: 'dengar', rep: 1, gap: 0, pauseEach: false, shadow: true };
    expect(effective(s, 2.5).gap).toBe(3);
    expect(effective(s, 0.2).gap).toBe(1);
    expect(effective({ ...s, gap: 5 }, 2.5).gap).toBe(5);
    expect(isControlled(s)).toBe(true);
    expect(effective({ ...s, mode: 'baca' }, 2.5).gap).toBe(0);
    expect(lineDur({ s: 1, e: 3, zh: '' })).toBe(2);
    expect(lineDur({ s: null, e: null, zh: '你好。' })).toBeCloseTo(0.6);
  });
});

describe('loop A–B', () => {
  it('urutan tombol dan lompatan', async () => {
    const { abStep, abJump } = await import('./sync');
    let ab = abStep(null, 10);
    expect(ab).toEqual({ a: 10, b: null });
    expect(abJump(ab, 50)).toBeNull();
    expect(abStep(ab, 10.2)).toEqual({ a: 10.2, b: null }); // terlalu dekat → A diganti
    ab = abStep(ab, 14);
    expect(ab).toEqual({ a: 10, b: 14 });
    expect(abJump(ab, 12)).toBeNull();
    expect(abJump(ab, 14)).toBe(10);
    expect(abJump(ab, 3)).toBe(10);
    expect(abStep(ab, 20)).toBeNull();
  });
});
