import { describe, expect, it } from 'vitest';
import { blockOf, buildBlocks, hasGroups } from './blocks';

const L = (zh: string, group?: number, s: number | null = null, tr = zh.toUpperCase()) => ({ zh, tr, s, group });

describe('buildBlocks', () => {
  const lines = [L('a', 0, 1), L('b', 0, 2), L('c', 1, 5), L('d'), L('e', 1, 9), L('f', 1, null)];

  it('per kalimat: satu kartu per kalimat', () => {
    const b = buildBlocks(lines, false);
    expect(b.map((x) => [x.from, x.to])).toEqual([[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]);
  });

  it('per paragraf: gabung kalimat berurutan dengan group sama', () => {
    const b = buildBlocks(lines, true);
    expect(b.map((x) => [x.from, x.to])).toEqual([[0, 2], [2, 3], [3, 4], [4, 6]]);
    expect(b[0]).toMatchObject({ zh: 'ab', tr: 'A B', s: 1 });
  });

  it('kalimat tanpa group memutus paragraf; group sama setelahnya jadi kartu baru', () => {
    const b = buildBlocks(lines, true);
    expect(b[1].zh).toBe('c');
    expect(b[3].zh).toBe('ef');
  });

  it('detik kartu = timestamp pertama yang ada', () => {
    const b = buildBlocks([L('x', 2, null), L('y', 2, 7)], true);
    expect(b).toHaveLength(1);
    expect(b[0].s).toBe(7);
  });

  it('terjemahan kosong dilewati saat digabung', () => {
    const b = buildBlocks([L('x', 0, 0, ''), L('y', 0, 1, 'Y')], true);
    expect(b[0].tr).toBe('Y');
  });

  it('blockOf menemukan kartu yang memuat kalimat', () => {
    const b = buildBlocks(lines, true);
    expect([0, 1, 2, 3, 4, 5].map((i) => blockOf(b, i))).toEqual([0, 0, 1, 2, 3, 3]);
    expect(blockOf(b, 99)).toBe(-1);
  });

  it('hasGroups', () => {
    expect(hasGroups(lines)).toBe(true);
    expect(hasGroups([L('x')])).toBe(false);
  });
});
