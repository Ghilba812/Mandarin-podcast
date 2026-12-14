/** Status penguasaan kata (gaya Migaku/LingQ). Disimpan per hanzi, berlaku di semua pelajaran. */
export type Mastery = 'baru' | 'belajar' | 'hafal';
export type PinyinMode = 'off' | 'new' | 'all';

export const MASTERY: { id: Mastery; label: string; key: string }[] = [
  { id: 'baru', label: 'Baru', key: '1' },
  { id: 'belajar', label: 'Belajar', key: '2' },
  { id: 'hafal', label: 'Hafal', key: '3' },
];

export const PINYIN_MODES: { id: PinyinMode; label: string }[] = [
  { id: 'off', label: 'Mati' },
  { id: 'new', label: 'Kata Baru' },
  { id: 'all', label: 'Semua' },
];

/** Hanya status selain "baru" yang disimpan; kata yang belum pernah ditandai = baru. */
export type Marks = Record<string, Exclude<Mastery, 'baru'>>;

export const masteryOf = (marks: Marks, hz: string): Mastery => marks[hz] ?? 'baru';

/** Pinyin kata ditampilkan? "Kata Baru" = semua kata yang belum Hafal. */
export function pinyinVisible(mode: PinyinMode, m: Mastery): boolean {
  if (mode === 'off') return false;
  if (mode === 'all') return true;
  return m !== 'hafal';
}

/** Tandai kata; "baru" menghapus tanda. Tidak mengubah input. */
export function setMark(marks: Marks, hz: string, m: Mastery): Marks {
  const next = { ...marks };
  if (m === 'baru') delete next[hz];
  else next[hz] = m;
  return next;
}

/** Saat kata disimpan ke Bank Kata, kata baru naik ke "belajar"; yang sudah hafal tetap. */
export const markOnSave = (marks: Marks, hz: string): Marks =>
  masteryOf(marks, hz) === 'baru' ? setMark(marks, hz, 'belajar') : marks;
