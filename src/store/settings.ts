import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AnswerType, Mode } from '@/lib/types';
import type { PinyinMode } from '@/lib/mastery';

export interface Settings {
  rate: number;
  /** Berapa kali tiap kalimat diputar (1–3). */
  rep: number;
  /** Jeda antar kalimat, detik (0–5). */
  gap: number;
  pauseEach: boolean;
  autoNext: boolean;
  /** TTS: bacakan terjemahan bahasa Indonesia setelah kalimat Mandarin. */
  sayTr: boolean;
  /** Pinyin: mati, hanya kata yang belum Hafal, atau semua. */
  pinyin: PinyinMode;
  /** Semua arti kalimat terbuka (mode Baca). */
  showTr: boolean;
  /** Mode Dengar: tampilkan arti kalimat aktif. */
  listenTr: boolean;
  /** Tampilan per paragraf (pakai field `group`). */
  paragraph: boolean;
  /** Ulang kalimat aktif terus-menerus. */
  loop: boolean;
  /** Gulir otomatis ke kalimat yang sedang diputar. */
  autoScroll: boolean;
  /** Video tampil di kolom kanan; false = audio saja (pemutar tetap terpasang). */
  videoOpen: boolean;
  ansType: AnswerType;
  mode: Mode;
  /** Geser semua timestamp (detik), untuk subtitle yang terlalu cepat/lambat. */
  offset: number;
  /** Pelajaran terakhir yang dibuka. */
  last: string;
  /** Tema: terang, gelap ("Warm Ink Night"), atau ikut sistem. */
  theme: Theme;
  /** Tanggal (YYYY-MM-DD) cadangan terakhir diekspor; '' = belum pernah. */
  lastBackup: string;
  /** Mode Tulis: nada pinyin wajib benar. */
  toneStrict: boolean;
  /** Jenis kartu di Ulasan: hanzi→arti, arti→hanzi, dengar, dikte. */
  cardMode: CardMode;
  /** Mode Dengar: jeda tiru otomatis sepanjang kalimat (shadowing). */
  shadow: boolean;
  /** Migrasi sekali jalan: kata di Bank Kata tanpa status → Belajar. */
  marksMigrated: boolean;
}

export type CardMode = 'hz' | 'tr' | 'audio' | 'dikte';
export type Theme = 'light' | 'dark' | 'system';

export const DEFAULT_SETTINGS: Settings = {
  rate: 1,
  rep: 1,
  gap: 0,
  pauseEach: false,
  autoNext: false,
  sayTr: false,
  pinyin: 'all',
  showTr: false,
  listenTr: true,
  paragraph: false,
  loop: false,
  autoScroll: true,
  videoOpen: true,
  ansType: 'py',
  mode: 'baca',
  offset: 0,
  last: 'B0',
  theme: 'system',
  lastBackup: '',
  toneStrict: false,
  cardMode: 'hz',
  shadow: false,
  marksMigrated: false,
};

interface SettingsStore extends Settings {
  update: (patch: Partial<Settings>) => void;
}

/** Pengaturan lama (v1) → v2: showPy → pinyin, showVideo → videoOpen. */
export function migrateSettings(old: Record<string, unknown>, version: number): Partial<Settings> {
  if (version >= 2) return old as Partial<Settings>;
  const { showPy, showVideo, ...rest } = old;
  const out: Record<string, unknown> = { ...rest };
  if (showPy === false) out.pinyin = 'off';
  if (typeof showVideo === 'boolean') out.videoOpen = showVideo;
  return out as Partial<Settings>;
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
    }),
    {
      name: 'tehsore-settings',
      version: 2,
      migrate: (old, version) => migrateSettings((old ?? {}) as Record<string, unknown>, version) as SettingsStore,
    },
  ),
);

export const getSettings = () => useSettings.getState();

/** Pengaturan yang ikut cadangan (tanpa fungsi). */
export function settingsSnapshot(): Record<string, unknown> {
  const { update: _u, ...rest } = useSettings.getState();
  return rest;
}

/** Terapkan pengaturan dari cadangan: hanya kunci yang dikenal dan bertipe sama. */
export function pickSettings(raw: Record<string, unknown>): Partial<Settings> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    const def = (DEFAULT_SETTINGS as unknown as Record<string, unknown>)[k];
    if (def !== undefined && typeof def === typeof v) out[k] = v;
  }
  return out as Partial<Settings>;
}

export function restoreSettings(raw: Record<string, unknown>) {
  useSettings.getState().update(pickSettings(raw));
}
