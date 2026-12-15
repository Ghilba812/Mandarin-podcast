import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { indexEntries, parseLine, type DictEntry } from './cedict';

/**
 * Kamus CC-CEDICT opsional di database terpisah ('tehsore-dict'): data rujukan yang bisa
 * diimpor ulang, jadi tidak ikut cadangan dan tidak menyentuh data belajar.
 * Aplikasi tidak pernah mengunduh kamus; pengguna memilih file sendiri.
 */
interface DictDB extends DBSchema {
  entries: { key: string; value: DictEntry[] };
  meta: { key: string; value: DictInfo };
}

export interface DictInfo {
  count: number;
  date: string;
  file: string;
}

const NAME = 'tehsore-dict';
let dbp: Promise<IDBPDatabase<DictDB>> | null = null;
const db = () =>
  (dbp ??= openDB<DictDB>(NAME, 1, {
    upgrade(d) {
      d.createObjectStore('entries');
      d.createObjectStore('meta');
    },
  }));

export async function dictInfo(): Promise<DictInfo | null> {
  try {
    return (await (await db()).get('meta', 'info')) ?? null;
  } catch {
    return null;
  }
}

/** Baca teks file; .gz dibuka dengan DecompressionStream bawaan browser. */
export async function readDictFile(file: File): Promise<string> {
  if (/\.gz$/i.test(file.name)) {
    const stream = file.stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).text();
  }
  if (/\.zip$/i.test(file.name)) throw new Error('File .zip belum didukung. Ekstrak dulu, lalu pilih cedict_ts.u8 (atau pakai versi .gz).');
  return file.text();
}

/** Pasang kamus dari teks CC-CEDICT. Kamus lama diganti. Mengembalikan jumlah entri. */
export async function installDict(text: string, file: string, onProgress?: (p: number) => void): Promise<number> {
  const entries: DictEntry[] = [];
  for (const line of text.split(/\r?\n/)) {
    const e = parseLine(line);
    if (e) entries.push(e);
  }
  if (entries.length < 10) throw new Error('Isi file tidak terbaca sebagai CC-CEDICT (format: 傳統 传统 [chuan2 tong3] /arti/).');
  const map = [...indexEntries(entries)];
  const d = await db();
  await d.clear('entries');
  const CHUNK = 5000;
  for (let k = 0; k < map.length; k += CHUNK) {
    const tx = d.transaction('entries', 'readwrite');
    for (const [hz, list] of map.slice(k, k + CHUNK)) void tx.store.put(list, hz);
    await tx.done;
    onProgress?.(Math.min(1, (k + CHUNK) / map.length));
  }
  const info: DictInfo = { count: entries.length, date: new Date().toISOString().slice(0, 10), file };
  await d.put('meta', info, 'info');
  return entries.length;
}

export async function removeDict() {
  const d = await db();
  await d.clear('entries');
  await d.clear('meta');
}

/** Entri untuk kata; bila tidak ada dan kata > 1 karakter, entri pertama tiap karakter. */
export async function lookup(hz: string): Promise<{ exact: boolean; items: DictEntry[] }> {
  const d = await db();
  const hit = await d.get('entries', hz);
  if (hit?.length) return { exact: true, items: hit };
  const chars = [...hz].filter((c) => /\p{Script=Han}/u.test(c));
  if (chars.length < 2) return { exact: true, items: [] };
  const per = await Promise.all(chars.map((c) => d.get('entries', c)));
  return { exact: false, items: per.flatMap((x) => (x?.[0] ? [x[0]] : [])) };
}
