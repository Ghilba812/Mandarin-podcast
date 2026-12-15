import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDB } from 'idb';
import * as store from './db';
import type { Backup } from './backup';
import type { Lesson } from './types';

const lesson = (id: string): Lesson => ({ id, v: 1, title: id, source: { type: 'tts' }, lines: [] });

async function wipe() {
  await store.closeDb();
  await new Promise<void>((res, rej) => {
    const r = indexedDB.deleteDatabase(store.DB_NAME);
    r.onsuccess = () => res();
    r.onerror = () => rej(r.error);
  });
}

beforeEach(wipe);
afterEach(() => store.closeDb());

describe('migrasi IndexedDB', () => {
  it('dari v2 (tanpa store mastery) ke v3: data lama tetap', async () => {
    const old = await openDB(store.DB_NAME, 2, {
      upgrade(d) {
        for (const n of ['lessons', 'media', 'progress', 'vocab']) d.createObjectStore(n);
      },
    });
    await old.put('lessons', lesson('L1'), 'L1');
    await old.put('vocab', { hz: '茶', due: '2026-12-01' }, '茶');
    old.close();

    expect((await store.listLessons()).map((l) => l.id)).toEqual(['L1']);
    expect(await store.listMastery()).toEqual({});
    await store.putMastery('茶', 'hafal');
    expect(await store.listMastery()).toEqual({ 茶: 'hafal' });
  });

  it('membuka ulang versi sama tidak mengubah data (idempoten)', async () => {
    await store.putLesson(lesson('L1'));
    await store.closeDb();
    expect((await store.listLessons()).length).toBe(1);
  });

  it('kata lama tanpa status → Belajar, sekali saja', async () => {
    await store.putVocab({ hz: '茶', due: '2026-12-01' } as never);
    await store.putVocab({ hz: '水', due: '2026-12-01' } as never);
    await store.putMastery('水', 'hafal');
    expect(await store.migrateVocabMarks()).toEqual(['茶']);
    expect(await store.listMastery()).toEqual({ 茶: 'belajar', 水: 'hafal' });
    expect(await store.migrateVocabMarks()).toEqual([]);
  });
});

describe('cadangan', () => {
  it('ekspor → pulihkan (gabung) mengembalikan data dan pengaturan', async () => {
    await store.putLesson(lesson('L1'));
    await store.putProgress('L1', { i: 3, sc: { 0: 90 } });
    await store.putMastery('茶', 'belajar');
    const b = await store.exportBackup({ rate: 0.9 });
    expect(b.version).toBe(2);
    expect(b.settings).toEqual({ rate: 0.9 });
    await wipe();
    const plan = await store.importBackup(b, 'merge');
    expect(plan.lessons.added).toBe(1);
    expect((await store.listLessons()).map((l) => l.id)).toEqual(['L1']);
    expect(await store.getProgress('L1')).toEqual({ i: 3, sc: { 0: 90 } });
    expect(await store.listMastery()).toEqual({ 茶: 'belajar' });
  });

  it('gabung mempertahankan data yang tidak ada di cadangan; ganti menghapusnya', async () => {
    await store.putLesson(lesson('L1'));
    await store.putLesson(lesson('L2'));
    await store.putMedia('L2', new Blob(['x']));
    const b: Backup = { kind: 'tehsore-backup', date: '2026-12-01', lessons: [lesson('L1')], progress: {} };
    await store.importBackup(b, 'merge');
    expect((await store.listLessons()).map((l) => l.id).sort()).toEqual(['L1', 'L2']);
    await store.importBackup(b, 'replace');
    expect((await store.listLessons()).map((l) => l.id)).toEqual(['L1']);
    expect(await store.getMedia('L2')).toBeTruthy(); // media tidak pernah dihapus
  });

  it('data rusak dilewati, bukan menggagalkan semuanya', async () => {
    const b = { kind: 'tehsore-backup', date: 'x', lessons: [lesson('L1'), { id: 5 }], progress: { L1: 'rusak' } } as unknown as Backup;
    const plan = await store.importBackup(b, 'merge');
    expect(plan.lessons).toMatchObject({ added: 1, skipped: 1 });
    expect(plan.progress.skipped).toBe(1);
    expect((await store.listLessons()).length).toBe(1);
  });
});

describe('riwayat (DB v4)', () => {
  it('dari v3 ke v4: data lama tetap, store activity bertambah', async () => {
    const old = await openDB(store.DB_NAME, 3, {
      upgrade(d) {
        for (const n of ['lessons', 'media', 'progress', 'vocab', 'mastery']) d.createObjectStore(n);
      },
    });
    await old.put('lessons', lesson('L1'), 'L1');
    await old.put('mastery', 'hafal', '茶');
    old.close();
    expect((await store.listLessons()).map((l) => l.id)).toEqual(['L1']);
    expect(await store.listMastery()).toEqual({ 茶: 'hafal' });
    expect(await store.listActivity()).toEqual({});
  });

  it('addActivity menjumlah; ikut cadangan dan pulihkan', async () => {
    await store.addActivity('2026-12-15', { sec: 30, lines: 1 });
    await store.addActivity('2026-12-15', { sec: 30, dict: 1, good: 1 });
    expect((await store.listActivity())['2026-12-15']).toEqual({ sec: 60, lines: 1, dict: 1, good: 1, cards: 0 });
    const b = await store.exportBackup();
    await wipe();
    const plan = await store.importBackup({ ...b, activity: { ...b.activity, rusak: { sec: 1 } as never } }, 'merge');
    expect(plan.activity).toMatchObject({ added: 1, skipped: 1 });
    expect(Object.keys(await store.listActivity())).toEqual(['2026-12-15']);
  });
});
