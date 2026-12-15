import type { Lesson, Progress } from './types';
import type { VocabItem } from './vocab';
import type { Marks } from './mastery';
import { validDay, type Day } from './activity';

/**
 * Format cadangan v2. v1 (tanpa `version`) tetap bisa dipulihkan.
 * File media (blob audio/video) tidak ikut: ukurannya bisa ratusan MB.
 */
export interface Backup {
  kind: 'tehsore-backup';
  version?: 2;
  date: string;
  lessons: Lesson[];
  progress: Record<string, Progress>;
  vocab?: VocabItem[];
  mastery?: Marks;
  /** Riwayat belajar per tanggal (sejak DB v4). */
  activity?: Record<string, Day>;
  /** Pengaturan aplikasi (localStorage). Dipulihkan hanya bila dipilih. */
  settings?: Record<string, unknown>;
}

export type RestoreMode = 'merge' | 'replace';

export const isBackup = (x: unknown): x is Backup =>
  !!x && typeof x === 'object' && (x as { kind?: string }).kind === 'tehsore-backup';

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

export const validLesson = (l: unknown): l is Lesson =>
  isObj(l) && typeof l.id === 'string' && !!l.id && !l.builtin && typeof l.title === 'string' && Array.isArray(l.lines);
export const validVocab = (v: unknown): v is VocabItem => isObj(v) && typeof v.hz === 'string' && !!v.hz && typeof v.due === 'string';
export const validProgress = (p: unknown): p is Progress => isObj(p) && typeof p.i === 'number' && isObj(p.sc);
const validMark = (m: unknown) => m === 'belajar' || m === 'hafal';

export interface Count {
  /** Belum ada di browser ini. */
  added: number;
  /** Sudah ada, akan ditimpa versi cadangan. */
  updated: number;
  /** Rusak/tidak valid, dilewati. */
  skipped: number;
  /** Ada di browser tapi tidak ada di cadangan: tetap (gabung) atau dihapus (ganti). */
  removed: number;
}

export interface RestorePlan {
  date: string;
  mode: RestoreMode;
  lessons: Count;
  vocab: Count;
  progress: Count;
  mastery: Count;
  activity: Count;
  hasSettings: boolean;
}

export interface Current {
  lessons: string[];
  vocab: string[];
  progress: string[];
  mastery: string[];
  activity?: string[];
}

function count(incoming: [string, boolean][], existing: string[], mode: RestoreMode): Count {
  const have = new Set(existing);
  const keys = new Set<string>();
  const c: Count = { added: 0, updated: 0, skipped: 0, removed: 0 };
  for (const [k, ok] of incoming) {
    if (!ok) c.skipped++;
    else {
      keys.add(k);
      if (have.has(k)) c.updated++;
      else c.added++;
    }
  }
  if (mode === 'replace') c.removed = existing.filter((k) => !keys.has(k)).length;
  return c;
}

/**
 * Hitung apa yang akan terjadi bila cadangan dipulihkan, tanpa mengubah apa pun.
 * Gabung: data cadangan menimpa yang sama, sisanya tetap. Ganti: data yang tidak
 * ada di cadangan dihapus (file media tidak pernah dihapus).
 */
export function planRestore(b: Backup, cur: Current, mode: RestoreMode): RestorePlan {
  return {
    date: b.date,
    mode,
    lessons: count((b.lessons ?? []).map((l) => [validLesson(l) ? l.id : '', validLesson(l)]), cur.lessons, mode),
    vocab: count((b.vocab ?? []).map((v) => [validVocab(v) ? v.hz : '', validVocab(v)]), cur.vocab, mode),
    progress: count(Object.entries(b.progress ?? {}).map(([k, p]) => [k, validProgress(p)]), cur.progress, mode),
    mastery: count(Object.entries(b.mastery ?? {}).map(([k, m]) => [k, validMark(m)]), cur.mastery, mode),
    activity: count(Object.entries(b.activity ?? {}).map(([k, d]) => [k, validDay(d) && /^\d{4}-\d{2}-\d{2}$/.test(k)]), cur.activity ?? [], mode),
    hasSettings: isObj(b.settings),
  };
}

/** Ringkasan satu baris untuk pesan hasil. */
export function summarize(p: RestorePlan): string {
  const part = (label: string, c: Count) =>
    `${label}: ${c.added} baru, ${c.updated} diperbarui${c.skipped ? `, ${c.skipped} dilewati (rusak)` : ''}${
      p.mode === 'replace' && c.removed ? `, ${c.removed} dihapus` : ''
    }`;
  return [part('Pelajaran', p.lessons), part('Kosakata', p.vocab), part('Progres', p.progress), part('Status kata', p.mastery), part('Riwayat (hari)', p.activity)].join('\n');
}

/** Berapa hari sejak cadangan terakhir; null = belum pernah. */
export function daysSince(date: string, today: string): number | null {
  if (!date) return null;
  const a = Date.parse(`${date}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86400000) : null;
}

/** Ingatkan cadangan bila ada data milik sendiri dan cadangan terakhir ≥ 7 hari / belum pernah. */
export function needsBackup(lastBackup: string, today: string, hasOwnData: boolean, every = 7): boolean {
  if (!hasOwnData) return false;
  const d = daysSince(lastBackup, today);
  return d == null || d >= every;
}
