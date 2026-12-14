/** Angka detik dari number, "12.5", "1:05", atau "1:02:03". */
export function toSeconds(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  const parts = s.split(':').map(Number);
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** 65 → "1:05". */
export function formatTime(t: number | null): string {
  if (t == null) return '—';
  return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
}

/** 65 → "01:05"; 3725 → "1:02:05". Untuk tombol waktu dan dock. */
export function formatClock(t: number | null | undefined): string {
  if (t == null || !Number.isFinite(t)) return '00:00';
  const x = Math.max(0, Math.floor(t));
  const h = Math.floor(x / 3600);
  const mm = String(Math.floor((x % 3600) / 60)).padStart(2, '0');
  const ss = String(x % 60).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Kecepatan → "0.75×", "1.0×", "1.15×". */
export function formatRate(r: number): string {
  return `${Number.isInteger(r) ? r.toFixed(1) : String(r)}×`;
}

/** Ambil ID video dari berbagai bentuk link YouTube. */
export function youtubeId(url: string | null | undefined): string | null {
  const u = String(url ?? '').trim();
  const m = u.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(u) ? u : null;
}

/** Pinyin → huruf a–z saja, tanpa nada; ü ditulis v. */
export function normalizePinyin(s: string): string {
  return String(s)
    .toLowerCase()
    .replace(/[üǖǘǚǜ]|u:/g, 'v')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
}

/** Hanya karakter Han. */
export function normalizeHanzi(s: string): string {
  return String(s).replace(/[^\u3400-\u9fff\uf900-\ufaff]/g, '');
}

/** Buang spasi dan tanda baca (untuk membandingkan gabungan kata dengan kalimat). */
export function core(s: string): string {
  return s.replace(/[\s\p{P}]/gu, '');
}

/** Tanggal lokal YYYY-MM-DD. */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
