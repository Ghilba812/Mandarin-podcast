import { describe, expect, it } from 'vitest';
import { daysSince, needsBackup, planRestore, summarize, type Backup } from './backup';

const lesson = (id: string) => ({ id, v: 1 as const, title: id, source: { type: 'tts' as const }, lines: [] });
const b: Backup = {
  kind: 'tehsore-backup',
  date: '2026-12-01',
  lessons: [lesson('L1'), lesson('L2'), { broken: true } as never],
  progress: { L1: { i: 2, sc: {} }, L9: { nope: 1 } as never },
  vocab: [{ hz: '茶', due: '2026-12-01' } as never, { hz: '' } as never],
  mastery: { 茶: 'hafal', 水: 'aneh' as never },
  settings: { rate: 1 },
};
const cur = { lessons: ['L1', 'L3'], vocab: ['茶', '水'], progress: ['L1'], mastery: [] };

describe('planRestore', () => {
  it('gabung: hitung baru, diperbarui, dilewati; tidak ada yang dihapus', () => {
    const p = planRestore(b, cur, 'merge');
    expect(p.lessons).toEqual({ added: 1, updated: 1, skipped: 1, removed: 0 });
    expect(p.progress).toEqual({ added: 0, updated: 1, skipped: 1, removed: 0 });
    expect(p.vocab).toEqual({ added: 0, updated: 1, skipped: 1, removed: 0 });
    expect(p.mastery).toEqual({ added: 1, updated: 0, skipped: 1, removed: 0 });
    expect(p.hasSettings).toBe(true);
  });
  it('ganti: data yang tidak ada di cadangan dihitung dihapus', () => {
    const p = planRestore(b, cur, 'replace');
    expect(p.lessons.removed).toBe(1); // L3
    expect(p.vocab.removed).toBe(1); // 水
  });
  it('pelajaran bawaan di cadangan dilewati', () => {
    const p = planRestore({ ...b, lessons: [{ ...lesson('B0'), builtin: true }] }, cur, 'merge');
    expect(p.lessons.skipped).toBe(1);
  });
  it('ringkasan menyebut yang dilewati dan dihapus', () => {
    const s = summarize(planRestore(b, cur, 'replace'));
    expect(s).toContain('Pelajaran: 1 baru, 1 diperbarui, 1 dilewati (rusak), 1 dihapus');
  });
});

describe('pengingat cadangan', () => {
  it('daysSince', () => {
    expect(daysSince('2026-12-08', '2026-12-15')).toBe(7);
    expect(daysSince('', '2026-12-15')).toBeNull();
  });
  it('ingatkan bila belum pernah / ≥ 7 hari, hanya bila ada data sendiri', () => {
    expect(needsBackup('', '2026-12-15', true)).toBe(true);
    expect(needsBackup('2026-12-10', '2026-12-15', true)).toBe(false);
    expect(needsBackup('2026-12-08', '2026-12-15', true)).toBe(true);
    expect(needsBackup('', '2026-12-15', false)).toBe(false);
  });
});
