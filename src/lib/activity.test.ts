import { describe, expect, it } from 'vitest';
import { active, addTo, grid, level, streak, total, validDay } from './activity';

const day = (p: Partial<{ sec: number; dict: number; cards: number }>) => addTo(undefined, p);

describe('riwayat belajar', () => {
  it('menjumlah dan memvalidasi', () => {
    const d = addTo(day({ sec: 30 }), { sec: 40, lines: 2 });
    expect(d).toEqual({ sec: 70, lines: 2, dict: 0, good: 0, cards: 0 });
    expect(validDay(d)).toBe(true);
    expect(validDay({ sec: 1 })).toBe(false);
  });
  it('aktif: ≥ 1 menit atau ada latihan', () => {
    expect(active(day({ sec: 59 }))).toBe(false);
    expect(active(day({ cards: 1 }))).toBe(true);
  });
  it('runtunan: hari ini belum belajar tidak memutus', () => {
    const days = { '2026-12-13': day({ sec: 90 }), '2026-12-14': day({ dict: 1 }) };
    expect(streak(days, '2026-12-15')).toBe(2);
    expect(streak({ ...days, '2026-12-15': day({ cards: 3 }) }, '2026-12-15')).toBe(3);
    expect(streak({ '2026-12-12': day({ sec: 90 }) }, '2026-12-15')).toBe(0);
  });
  it('total 7 hari', () => {
    const days = { '2026-12-15': day({ sec: 60 }), '2026-12-09': day({ sec: 60 }), '2026-12-08': day({ sec: 600 }) };
    expect(total(days, '2026-12-15', 7).sec).toBe(120);
  });
  it('tingkat kalender', () => {
    expect(level(undefined)).toBe(0);
    expect(level(day({ sec: 120 }))).toBe(1);
    expect(level(day({ sec: 3000 }))).toBe(4);
  });
  it('kisi: kolom terakhir memuat hari ini, Senin di baris pertama', () => {
    const g = grid('2026-12-16', 2); // Rabu
    expect(g[1][0]).toBe('2026-12-14'); // Senin
    expect(g[1][2]).toBe('2026-12-16');
    expect(g[1][3]).toBeNull();
    expect(g[0][0]).toBe('2026-12-07');
  });
});
