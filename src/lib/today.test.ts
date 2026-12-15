import { describe, expect, it } from 'vitest';
import { todayPlan } from './today';

const base = { due: 0, lessons: [], progress: {}, weak: {}, backupDue: false, ready: 0 };

describe('todayPlan', () => {
  it('kosong bila tidak ada yang perlu dilakukan', () => {
    expect(todayPlan(base)).toEqual([]);
  });
  it('urutan: ulasan, antrean, lanjutkan, siap Hafal, cadangan (maks 4)', () => {
    const plan = todayPlan({
      due: 5,
      lessons: [
        { id: 'a', title: 'A', n: 10 },
        { id: 'b', title: 'B', n: 10 },
      ],
      progress: { a: { i: 3, sc: {} }, b: { i: 9, sc: {} } },
      weak: { a: 2 },
      backupDue: true,
      ready: 1,
    });
    expect(plan.map((p) => p.kind)).toEqual(['review', 'retry', 'continue', 'ready']);
    expect(plan[2]).toMatchObject({ lesson: 'a', pct: 40 }); // b sudah selesai (100%)
  });
  it('antrean dari pelajaran yang sudah dihapus diabaikan', () => {
    expect(todayPlan({ ...base, weak: { x: 3 } })).toEqual([]);
  });
});
