/**
 * Editor timestamp: operasi murni atas daftar {s, e} per kalimat. Tidak pernah memperbaiki
 * sendiri; masalah hanya dilaporkan (issues) agar pengguna yang memutuskan.
 */
export interface Span {
  s: number | null;
  e: number | null;
}
export type Field = 's' | 'e';

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Geser satu nilai ±d detik (dibulatkan 0,01; tidak di bawah 0). Nilai kosong tidak diubah. */
export function nudge(ts: Span[], i: number, f: Field, d: number): Span[] {
  const v = ts[i]?.[f];
  if (v == null) return ts;
  return ts.map((t, k) => (k === i ? { ...t, [f]: Math.max(0, r2(v + d)) } : t));
}

/** Isi satu nilai dengan waktu `t`. */
export function setAt(ts: Span[], i: number, f: Field, t: number): Span[] {
  if (!ts[i]) return ts;
  return ts.map((x, k) => (k === i ? { ...x, [f]: Math.max(0, r2(t)) } : x));
}

/**
 * Tap-to-sync: tandai awal kalimat `p` pada waktu `t`; akhir kalimat sebelumnya ikut
 * diisi `t` (batas kalimat). Kembalikan data baru dan penunjuk berikutnya.
 */
export function tap(ts: Span[], p: number, t: number): { ts: Span[]; p: number } {
  if (p < 0 || p >= ts.length) return { ts, p };
  let out = setAt(ts, p, 's', t);
  if (p > 0) out = setAt(out, p - 1, 'e', t);
  return { ts: out, p: p + 1 };
}

export type IssueKind = 'kosong' | 'terbalik' | 'tumpang' | 'mundur';
export interface Issue {
  i: number;
  kind: IssueKind;
}

export const ISSUE_TEXT: Record<IssueKind, string> = {
  kosong: 'belum ada waktu mulai',
  terbalik: 'akhir tidak setelah awal',
  tumpang: 'mulai sebelum kalimat sebelumnya selesai',
  mundur: 'mulai sebelum kalimat sebelumnya mulai',
};

/** Periksa urutan dan tumpang tindih (toleransi 0,05 dtk). */
export function issues(ts: Span[]): Issue[] {
  const out: Issue[] = [];
  let prev: Span | null = null;
  ts.forEach((t, i) => {
    if (t.s == null) {
      out.push({ i, kind: 'kosong' });
      return;
    }
    if (t.e != null && t.e <= t.s) out.push({ i, kind: 'terbalik' });
    if (prev?.s != null) {
      if (t.s < prev.s) out.push({ i, kind: 'mundur' });
      else if (prev.e != null && t.s < prev.e - 0.05) out.push({ i, kind: 'tumpang' });
    }
    prev = t;
  });
  return out;
}

/** Jumlah kalimat yang berbeda dari data awal. */
export const changed = (a: Span[], b: Span[]) => a.filter((x, i) => x.s !== b[i]?.s || x.e !== b[i]?.e).length;

/** Riwayat undo/redo sederhana (maks 200 langkah). */
export interface History<T> {
  past: T[];
  now: T;
  future: T[];
}
export const history = <T>(now: T): History<T> => ({ past: [], now, future: [] });
export function push<T>(h: History<T>, next: T): History<T> {
  if (next === h.now) return h;
  return { past: [...h.past, h.now].slice(-200), now: next, future: [] };
}
export function undo<T>(h: History<T>): History<T> {
  if (!h.past.length) return h;
  return { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], future: [h.now, ...h.future] };
}
export function redo<T>(h: History<T>): History<T> {
  if (!h.future.length) return h;
  return { past: [...h.past, h.now], now: h.future[0], future: h.future.slice(1) };
}
