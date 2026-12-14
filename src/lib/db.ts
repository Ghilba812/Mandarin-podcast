import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Lesson, Progress } from './types';
import type { VocabItem } from './vocab';
import type { Marks } from './mastery';
import { today } from './text';

interface TehSoreDB extends DBSchema {
  lessons: { key: string; value: Lesson };
  media: { key: string; value: Blob };
  progress: { key: string; value: Progress };
  vocab: { key: string; value: VocabItem };
  mastery: { key: string; value: 'belajar' | 'hafal' };
}

let dbp: Promise<IDBPDatabase<TehSoreDB>> | null = null;
function db() {
  dbp ??= openDB<TehSoreDB>('tehsore-player', 3, {
    upgrade(d) {
      for (const name of ['lessons', 'media', 'progress', 'vocab', 'mastery'] as const) {
        if (!d.objectStoreNames.contains(name)) d.createObjectStore(name);
      }
    },
  });
  return dbp;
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

export interface Backup {
  kind: 'tehsore-backup';
  date: string;
  lessons: Lesson[];
  progress: Record<string, Progress>;
  vocab?: VocabItem[];
  mastery?: Marks;
}

/** Semua pelajaran + progres + bank kata + status kata (tanpa file media). */
export async function exportBackup(): Promise<Backup> {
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
  return { kind: 'tehsore-backup', date: today(), lessons, progress, vocab, mastery };
}

export async function importBackup(b: Backup): Promise<number> {
  const d = await db();
  let n = 0;
  for (const l of b.lessons ?? []) {
    if (!l.id || l.builtin) continue;
    await d.put('lessons', l, l.id);
    n++;
  }
  for (const [k, v] of Object.entries(b.progress ?? {})) await d.put('progress', v, k);
  for (const v of b.vocab ?? []) if (v?.hz) await d.put('vocab', v, v.hz);
  for (const [k, v] of Object.entries(b.mastery ?? {})) if (v === 'belajar' || v === 'hafal') await d.put('mastery', v, k);
  return n;
}

export const isBackup = (x: unknown): x is Backup =>
  !!x && typeof x === 'object' && (x as { kind?: string }).kind === 'tehsore-backup';
