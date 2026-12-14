import type { Word } from './types';
import { masteryOf, type Marks, type Mastery } from './mastery';
import { normalizePinyin } from './text';

/** Satu kata di bank kata, beserta kalimat dan detik asalnya. */
export interface VocabItem {
  /** Hanzi; juga kunci di IndexedDB (satu entri per kata). */
  hz: string;
  py: string;
  /** Arti kata. */
  tr: string;
  /** Kalimat asal (hanzi) dan terjemahannya. */
  zh: string;
  ztr: string;
  lesson: string;
  title: string;
  /** Indeks kalimat asal di pelajaran. */
  line: number;
  /** Detik mulai kalimat asal, null bila tanpa timestamp. */
  s: number | null;
  added: number;
  /** Kotak Leitner 0–4. */
  box: number;
  /** Jatuh tempo berikutnya, YYYY-MM-DD. */
  due: string;
}

/** Jarak ulang (hari) per kotak Leitner. */
export const INTERVALS = [1, 3, 7, 14, 30];

/** 'YYYY-MM-DD' + n hari. */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export interface VocabSource {
  lesson: { id: string; title: string };
  line: number;
  zh: string;
  tr: string;
  s: number | null;
}

/** Kata baru: kotak 0, langsung jatuh tempo hari ini. */
export function makeVocab(word: Word, src: VocabSource, today: string, now = Date.now()): VocabItem {
  return {
    hz: word[0],
    py: word[1] ?? '',
    tr: word[2] ?? '',
    zh: src.zh,
    ztr: src.tr,
    lesson: src.lesson.id,
    title: src.lesson.title,
    line: src.line,
    s: src.s,
    added: now,
    box: 0,
    due: today,
  };
}

/** Ingat → naik satu kotak, ulang setelah INTERVALS[kotak lama]. Lupa → kotak 0, ulang besok. */
export function review(item: VocabItem, ok: boolean, today: string): VocabItem {
  if (!ok) return { ...item, box: 0, due: addDays(today, INTERVALS[0]) };
  const box = Math.min(item.box, INTERVALS.length - 1);
  return { ...item, box: Math.min(box + 1, INTERVALS.length - 1), due: addDays(today, INTERVALS[box]) };
}

export const isDue = (item: Pick<VocabItem, 'due'>, today: string) => item.due <= today;

/** Jumlah kata yang jatuh tempo hari ini (badge Kosakata). */
export const dueCount = (items: Pick<VocabItem, 'due'>[], today: string) => items.filter((v) => isDue(v, today)).length;

/** Tanggal ulasan terdekat yang belum jatuh tempo, atau null. */
export function nextDue(items: Pick<VocabItem, 'due'>[], today: string): string | null {
  const later = items.map((v) => v.due).filter((d) => d > today).sort();
  return later[0] ?? null;
}

/** Kartu untuk latihan: yang jatuh tempo (paling lama dulu); kalau tidak ada, semua kata (terbaru dulu). */
export function studyDeck(items: VocabItem[], today: string): { cards: VocabItem[]; due: boolean } {
  const due = items.filter((v) => isDue(v, today)).sort((a, b) => a.due.localeCompare(b.due) || a.added - b.added);
  if (due.length) return { cards: due, due: true };
  return { cards: [...items].sort((a, b) => b.added - a.added), due: false };
}

/** Cari (hanzi, pinyin tanpa nada, arti) + saring status penguasaan. */
export function filterVocab(items: VocabItem[], query: string, mastery: Mastery | 'all', marks: Marks): VocabItem[] {
  const q = query.trim().toLowerCase();
  const qp = normalizePinyin(q);
  return items.filter((v) => {
    if (mastery !== 'all' && masteryOf(marks, v.hz) !== mastery) return false;
    if (!q) return true;
    return v.hz.includes(q) || v.tr.toLowerCase().includes(q) || (!!qp && normalizePinyin(v.py).includes(qp));
  });
}

const cell = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** CSV untuk Anki/Excel: BOM UTF-8, kolom berkutip. */
export function toCsv(items: VocabItem[]): string {
  const head = ['Hanzi', 'Pinyin', 'Arti', 'Kalimat', 'Arti kalimat', 'Pelajaran', 'Detik'];
  const rows = items.map((v) => [v.hz, v.py, v.tr, v.zh, v.ztr, v.title, v.s == null ? '' : Math.round(v.s * 10) / 10]);
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}
