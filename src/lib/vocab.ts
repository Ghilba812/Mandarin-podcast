import type { Word } from './types';
import { masteryOf, type Marks, type Mastery } from './mastery';
import { normalizePinyin } from './text';
import { syllables } from './pinyin';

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
  /** Riwayat ulasan (opsional; data lama belum punya). */
  ok?: number;
  bad?: number;
  /** Benar berturut-turut sejak salah terakhir. */
  streak?: number;
  /** Tanggal ulasan terakhir, YYYY-MM-DD. */
  last?: string;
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
  const hist = ok
    ? { ok: (item.ok ?? 0) + 1, bad: item.bad ?? 0, streak: (item.streak ?? 0) + 1, last: today }
    : { ok: item.ok ?? 0, bad: (item.bad ?? 0) + 1, streak: 0, last: today };
  if (!ok) return { ...item, ...hist, box: 0, due: addDays(today, INTERVALS[0]) };
  const box = Math.min(item.box, INTERVALS.length - 1);
  return { ...item, ...hist, box: Math.min(box + 1, INTERVALS.length - 1), due: addDays(today, INTERVALS[box]) };
}

/**
 * Saran "siap Hafal": minimal 3 kali benar berturut-turut dan sudah di kotak ≥ 4 (jarak ≥ 14 hari),
 * artinya pernah diingat setelah jeda seminggu. Hanya saran: status tidak pernah diubah otomatis.
 */
export const readyToMaster = (v: Pick<VocabItem, 'box' | 'streak'>) => (v.streak ?? 0) >= 3 && v.box >= 3;

/** Sering salah: minimal 2 kali lupa dan lupa ≥ ingat. */
export const struggling = (v: Pick<VocabItem, 'ok' | 'bad'>) => (v.bad ?? 0) >= 2 && (v.bad ?? 0) >= (v.ok ?? 0);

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
export type VocabFilter = Mastery | 'all' | 'sulit' | 'siap';

export function filterVocab(items: VocabItem[], query: string, mastery: VocabFilter, marks: Marks): VocabItem[] {
  const q = query.trim().toLowerCase();
  const qp = normalizePinyin(q);
  return items.filter((v) => {
    if (mastery === 'sulit') {
      if (!struggling(v)) return false;
    } else if (mastery === 'siap') {
      if (!readyToMaster(v) || masteryOf(marks, v.hz) === 'hafal') return false;
    } else if (mastery !== 'all' && masteryOf(marks, v.hz) !== mastery) return false;
    if (!q) return true;
    return v.hz.includes(q) || v.tr.toLowerCase().includes(q) || (!!qp && normalizePinyin(v.py).includes(qp));
  });
}

const cell = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** CSV untuk Anki/Excel: BOM UTF-8, kolom berkutip. */
export function toCsv(items: VocabItem[]): string {
  const head = ['Hanzi', 'Pinyin', 'Arti', 'Kalimat', 'Arti kalimat', 'Pelajaran', 'Detik', 'Benar', 'Salah', 'Terakhir'];
  const rows = items.map((v) => [v.hz, v.py, v.tr, v.zh, v.ztr, v.title, v.s == null ? '' : Math.round(v.s * 10) / 10, v.ok ?? 0, v.bad ?? 0, v.last ?? '']);
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

export interface WordAnswer {
  ok: boolean;
  /** Huruf benar tapi nada salah/kosong (hanya bermakna untuk jawaban pinyin). */
  toneOff: boolean;
  kind: 'hz' | 'py';
}

/**
 * Nilai jawaban dikte kata: hanzi harus sama persis; pinyin dibandingkan tanpa nada,
 * kecuali `strict` (Wajib Nada) — maka nada tiap suku kata juga harus sama.
 */
export function checkWordAnswer(item: Pick<VocabItem, 'hz' | 'py'>, input: string, strict = false): WordAnswer {
  const s = input.trim();
  if (/\p{Script=Han}/u.test(s)) return { ok: s.replace(/[^\p{Script=Han}]/gu, '') === item.hz.replace(/[^\p{Script=Han}]/gu, ''), toneOff: false, kind: 'hz' };
  const base = normalizePinyin(s) === normalizePinyin(item.py) && !!normalizePinyin(s);
  if (!base) return { ok: false, toneOff: false, kind: 'py' };
  const want = syllables(item.py);
  const got = syllables(s);
  const toneOff = !!want && !!got && (want.length !== got.length || want.some((w, k) => w.tone !== got[k].tone));
  return { ok: strict ? !toneOff : true, toneOff, kind: 'py' };
}
