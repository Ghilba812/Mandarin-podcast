import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Lesson, Progress } from './types';
import type { VocabItem } from './vocab';
import type { Marks } from './mastery';
import { today } from './text';
import { addTo, validDay, type Day } from './activity';
import { isBackup, planRestore, validLesson, validProgress, validVocab, type Backup, type Current, type RestoreMode, type RestorePlan } from './backup';

export { isBackup, type Backup };

interface TehSoreDB extends DBSchema {
  lessons: { key: string; value: Lesson };
  media: { key: string; value: Blob };
  progress: { key: string; value: Progress };
  vocab: { key: string; value: VocabItem };
  mastery: { key: string; value: 'belajar' | 'hafal' };
  activity: { key: string; value: Day };
}

export const DB_NAME = 'tehsore-player';
export const DB_VERSION = 4;
export const STORES = ['lessons', 'media', 'progress', 'vocab', 'mastery', 'activity'] as const;

let dbp: Promise<IDBPDatabase<TehSoreDB>> | null = null;

/**
 * Buka database. Migrasi bersifat idempoten: tiap versi hanya menambah store
 * yang belum ada, tidak pernah menghapus atau mengubah data lama.
 *   v1: lessons, media, progress · v2: + vocab · v3: + mastery · v4: + activity
 */
function db() {
  dbp ??= openDB<TehSoreDB>(DB_NAME, DB_VERSION, {
    upgrade(d) {
      for (const name of STORES) if (!d.objectStoreNames.contains(name)) d.createObjectStore(name);
    },
    blocked() {
      console.warn('Teh Sore: database terkunci oleh tab lain yang memakai versi lama.');
    },
    terminated() {
      dbp = null;
    },
  }).catch((e) => {
    dbp = null; // coba lagi di pemanggilan berikutnya
    throw new Error(`Penyimpanan browser tidak bisa dibuka (${(e as Error).message}). Mode privat atau ruang penuh?`);
  });
  return dbp;
}

/** Untuk test: tutup koneksi agar database bisa dihapus/dibuka ulang. */
export async function closeDb() {
  const p = dbp;
  dbp = null;
  if (p) (await p.catch(() => null))?.close();
}

export async function listLessons(): Promise<Lesson[]> {
  const all = await (await db()).getAll('lessons');
  return all.sort((a, b) => (a.added ?? 0) - (b.added ?? 0));
}
export const putLesson = async (l: Lesson) => (await db()).put('lessons', l, l.id);
export async function deleteLesson(id: string) {
  const d = await db();
  await Promise.all([d.delete('lessons', id), d.delete('media', id), d.delete('progress', id)]);
}

export const getMedia = async (id: string) => (await db()).get('media', id);
export const putMedia = async (id: string, blob: Blob) => (await db()).put('media', blob, id);

export async function getProgress(id: string): Promise<Progress> {
  return (await (await db()).get('progress', id)) ?? { i: 0, sc: {} };
}
export const putProgress = async (id: string, p: Progress) => (await db()).put('progress', p, id);

/** Bank kata, terbaru dulu. */
export async function listVocab(): Promise<VocabItem[]> {
  const all = await (await db()).getAll('vocab');
  return all.sort((a, b) => b.added - a.added);
}
export const putVocab = async (v: VocabItem) => (await db()).put('vocab', v, v.hz);
export const deleteVocab = async (hz: string) => (await db()).delete('vocab', hz);

/** Status penguasaan semua kata yang pernah ditandai. */
export async function listMastery(): Promise<Marks> {
  const d = await db();
  const keys = await d.getAllKeys('mastery');
  const vals = await d.getAll('mastery');
  return Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
}
export async function putMastery(hz: string, m: 'baru' | 'belajar' | 'hafal') {
  const d = await db();
  if (m === 'baru') await d.delete('mastery', hz);
  else await d.put('mastery', m, hz);
}

/** Progres semua pelajaran (untuk Pustaka). */
export async function allProgress(): Promise<Record<string, Progress>> {
  const d = await db();
  const keys = await d.getAllKeys('progress');
  const vals = await d.getAll('progress');
  return Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
}

/** Riwayat belajar per hari. */
export async function listActivity(): Promise<Record<string, Day>> {
  const d = await db();
  const keys = await d.getAllKeys('activity');
  const vals = await d.getAll('activity');
  return Object.fromEntries(keys.map((k, i) => [k, vals[i]]));
}

/** Tambahkan ke hari `date` (baca-ubah-tulis dalam satu transaksi). */
export async function addActivity(date: string, patch: Partial<Day>) {
  const d = await db();
  const tx = d.transaction('activity', 'readwrite');
  const next = addTo(await tx.store.get(date), patch);
  await tx.store.put(next, date);
  await tx.done;
  return next;
}

/** Semua pelajaran + progres + bank kata + status kata + riwayat (tanpa file media). */
export async function exportBackup(settings?: Record<string, unknown>): Promise<Backup> {
  const d = await db();
  const lessons = await d.getAll('lessons');
  const keys = await d.getAllKeys('progress');
  const progress: Record<string, Progress> = {};
  for (const k of keys) {
    const p = await d.get('progress', k);
    if (p) progress[k] = p;
  }
  const vocab = await d.getAll('vocab');
  const mastery = await listMastery();
  const activity = await listActivity();
  return { kind: 'tehsore-backup', version: 2, date: today(), lessons, progress, vocab, mastery, activity, settings };
}

async function current(): Promise<Current> {
  const d = await db();
  const [lessons, vocab, progress, mastery, activity] = await Promise.all([
    d.getAllKeys('lessons'),
    d.getAllKeys('vocab'),
    d.getAllKeys('progress'),
    d.getAllKeys('mastery'),
    d.getAllKeys('activity'),
  ]);
  return { lessons, vocab, progress, mastery, activity };
}

/** Pratinjau pemulihan: tidak mengubah data. */
export async function previewBackup(b: Backup, mode: RestoreMode): Promise<RestorePlan> {
  return planRestore(b, await current(), mode);
}

/**
 * Pulihkan cadangan dalam satu transaksi (semua atau tidak sama sekali).
 * Gabung: timpa yang sama, sisanya tetap. Ganti: kosongkan pelajaran, progres,
 * kosakata, dan status kata dulu. File media tidak pernah dihapus.
 */
export async function importBackup(b: Backup, mode: RestoreMode = 'merge'): Promise<RestorePlan> {
  const plan = await previewBackup(b, mode);
  const d = await db();
  const names = ['lessons', 'progress', 'vocab', 'mastery', 'activity'] as const;
  const tx = d.transaction([...names], 'readwrite');
  if (mode === 'replace') await Promise.all(names.map((n) => tx.objectStore(n).clear()));
  for (const l of b.lessons ?? []) if (validLesson(l)) await tx.objectStore('lessons').put(l, l.id);
  for (const [k, v] of Object.entries(b.progress ?? {})) if (validProgress(v)) await tx.objectStore('progress').put(v, k);
  for (const v of b.vocab ?? []) if (validVocab(v)) await tx.objectStore('vocab').put(v, v.hz);
  for (const [k, v] of Object.entries(b.mastery ?? {})) if (v === 'belajar' || v === 'hafal') await tx.objectStore('mastery').put(v, k);
  for (const [k, v] of Object.entries(b.activity ?? {})) if (validDay(v) && /^\d{4}-\d{2}-\d{2}$/.test(k)) await tx.objectStore('activity').put(v, k);
  await tx.done;
  return plan;
}

/**
 * Migrasi sekali jalan: kata di Bank Kata yang belum punya status menjadi Belajar
 * (kata yang disimpan sebelum status kata ada). Mengembalikan daftar kata yang diubah.
 */
export async function migrateVocabMarks(): Promise<string[]> {
  const d = await db();
  const tx = d.transaction(['vocab', 'mastery'], 'readwrite');
  const words = (await tx.objectStore('vocab').getAllKeys()) as string[];
  const changed: string[] = [];
  for (const hz of words) {
    if ((await tx.objectStore('mastery').get(hz)) == null) {
      await tx.objectStore('mastery').put('belajar', hz);
      changed.push(hz);
    }
  }
  await tx.done;
  return changed;
}

