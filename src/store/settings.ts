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
}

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
