import type { Line } from './types';
import { lcsMark } from './grade';

/** Satu potongan subtitle. `e` null = sampai potongan berikutnya. */
export interface Cue {
  s: number;
  e: number | null;
  text: string;
}

/** "00:01:02,500" / "01:02.5" / "1:02" / "62" → detik. */
export function parseStamp(v: string): number | null {
  const m = v.trim().replace(',', '.').match(/^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (!m) return /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : null;
  return (Number(m[1] ?? 0) * 60 + Number(m[2])) * 60 + Number(m[3]);
}

const ARROW = /^\s*([\d:.,]+)\s*-->\s*([\d:.,]+)/;
const LEAD = /^\s*\[?((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d+)?)\]?(?:\s+|$)(.*)$/;
/** Teks aksesibilitas panel transkrip YouTube, mis. "1 minute, 5 seconds" / "5 detik". */
const SPOKEN = /^\d+\s*(?:hours?|minutes?|seconds?|jam|menit|detik)\b[\s\d,a-z]*$/i;

const clean = (s: string) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/\{[^}]*\}/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Baca subtitle: SRT, WebVTT, atau teks yang disalin dari panel
 * "Tampilkan transkrip" YouTube (timestamp di baris sendiri atau di awal baris).
 */
export function parseSubtitle(text: string): Cue[] {
  const lines = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
  const cues: Cue[] = [];
  const srt = lines.some((l) => ARROW.test(l));
  let cur: Cue | null = null;
  const push = () => {
    if (cur && clean(cur.text)) cues.push({ ...cur, text: clean(cur.text) });
    cur = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (srt) {
      const m = line.match(ARROW);
      if (m) {
        push();
        const s = parseStamp(m[1]);
        if (s != null) cur = { s, e: parseStamp(m[2]), text: '' };
      } else if (!line) push();
      else if (cur && !/^\d+$/.test(line) && !/^(WEBVTT|NOTE|STYLE|Kind:|Language:)/.test(line)) cur.text += ' ' + line;
      continue;
    }
    if (!line || SPOKEN.test(line)) continue;
    const m = line.match(LEAD);
    const s = m ? parseStamp(m[1]) : null;
    if (m && s != null) {
      push();
      cur = { s, e: null, text: m[2] };
    } else if (cur) cur.text += ' ' + line;
  }
  push();
  cues.sort((a, b) => a.s - b.s);
  return cues;
}

/** Kunci pencocokan: hanzi + huruf/angka latin kecil. Tanda baca dan spasi dibuang. */
export function matchKey(s: string): string {
  return s.toLowerCase().replace(/[^㐀-鿿豈-﫿a-z0-9]/g, '');
}

export interface AlignResult {
  /** s/e baru per kalimat; null = tidak ketemu (timestamp lama dipertahankan). */
  times: ({ s: number; e: number } | null)[];
  matched: number;
  /** Persentase huruf kalimat yang ketemu di subtitle. */
  coverage: number;
}

/**
 * Cocokkan kalimat pelajaran dengan subtitle. Teks subtitle disambung jadi satu
 * aliran huruf; tiap huruf mendapat waktu (dibagi rata dalam potongannya).
 * Kalimat dicari berurutan di depan penunjuk dengan LCS pada potongan
 * sepanjang kalimat, agar huruf umum yang nyasar (的, 了) tidak menarik waktu
 * terlalu jauh.
 */
export function alignLines(lines: Pick<Line, 'zh'>[], cues: Cue[], minRatio = 0.5): AlignResult {
  let stream = '';
  const at: number[] = [];
  const dur: number[] = [];
  cues.forEach((c, i) => {
    const k = matchKey(c.text);
    if (!k) return;
    const next = cues[i + 1]?.s;
    const end = c.e != null && c.e > c.s ? c.e : next != null && next > c.s ? next : c.s + Math.max(1.5, k.length * 0.3);
    const step = (end - c.s) / k.length;
    for (let j = 0; j < k.length; j++) {
      at.push(c.s + step * j);
      dur.push(step);
    }
    stream += k;
  });

  const times: AlignResult['times'] = [];
  let ptr = 0;
  let hit = 0;
  let total = 0;

  for (const l of lines) {
    const key = matchKey(l.zh);
    total += key.length;
    if (!key || ptr >= stream.length) {
      times.push(null);
      continue;
    }
    // Cari dekat penunjuk dulu; bila gagal (mis. intro panjang tidak ada di pelajaran), cari lebih jauh.
    let found = cluster(stream.slice(ptr, ptr + key.length * 3 + 80), key, minRatio);
    if (!found) found = cluster(stream.slice(ptr, ptr + 3000), key, minRatio, true);
    if (!found) {
      times.push(null);
      continue;
    }
    const n = found.n;
    hit += n;
    const first = ptr + found.first;
    const last = ptr + found.last;
    times.push({ s: round(at[first]), e: round(at[last] + dur[last]) });
    ptr = last + 1;
  }

  // Jangan tumpang tindih: e tidak melewati s kalimat berikutnya yang ketemu.
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    const next = times.slice(i + 1).find(Boolean);
    if (t && next && t.e > next.s) t.e = next.s;
  }
  return {
    times,
    matched: times.filter(Boolean).length,
    coverage: total ? Math.round((100 * hit) / total) : 0,
  };
}

const round = (t: number) => Math.round(t * 100) / 100;

/**
 * Posisi terbaik kalimat `key` di `win`: dicoba dari tiap huruf yang sama dengan
 * huruf kalimat (jendela lebar: tiga huruf awal saja), LCS pada potongan sepanjang
 * 1,5× kalimat + 4. Hasil terbanyak menang; seri → yang paling awal.
 * null bila kurang dari `minRatio` huruf kalimat yang ketemu.
 */
function cluster(win: string, key: string, minRatio: number, wide = false) {
  const span = Math.ceil(key.length * 1.5) + 4;
  // Jendela dekat: mulai dari huruf mana pun di kalimat (awal kalimat bisa sudah dipakai kalimat sebelumnya).
  const heads = new Set(wide ? key.slice(0, 3) : key);
  let best: { first: number; last: number; n: number } | null = null;
  for (let p = 0; p < win.length; p++) {
    if (!heads.has(win[p])) continue;
    const mark = lcsMark(win.slice(p, p + span), key);
    let n = 0;
    let first = -1;
    let last = -1;
    mark.forEach((ok, j) => {
      if (!ok) return;
      n++;
      if (first < 0) first = j;
      last = j;
    });
    if (n && (!best || n > best.n)) best = { first: p + first, last: p + last, n };
    if (n === key.length) break;
  }
  return best && best.n / key.length >= minRatio ? best : null;
}

/** Pasang hasil penyelarasan ke kalimat; kalimat yang tidak ketemu tetap memakai timestamp lamanya. */
export function applyTimes<L extends Pick<Line, 's' | 'e'>>(lines: L[], times: AlignResult['times']): L[] {
  return lines.map((l, i) => {
    const t = times[i];
    return t ? { ...l, s: t.s, e: t.e } : l;
  });
}
