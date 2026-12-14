import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AnswerType, Mode } from '@/lib/types';

export interface Settings {
  rate: number;
  /** Berapa kali tiap kalimat diputar (1–3). */
  rep: number;
  /** Jeda antar kalimat, detik. */
  gap: number;
  pauseEach: boolean;
  autoNext: boolean;
  /** TTS: bacakan terjemahan bahasa Indonesia setelah kalimat Mandarin. */
  sayTr: boolean;
  showPy: boolean;
  /** Semua arti kalimat terbuka. */
  showTr: boolean;
  /** Tampilan per paragraf (pakai field `group`). */
  paragraph: boolean;
  /** Ulang kalimat aktif terus-menerus. */
  loop: boolean;
  /** Gulir otomatis ke kartu yang sedang diputar. */
  autoScroll: boolean;
  /** Video mini mengambang di pojok. */
  showVideo: boolean;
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
  showPy: true,
  showTr: false,
  paragraph: false,
  loop: false,
  autoScroll: true,
  showVideo: true,
  ansType: 'py',
  mode: 'baca',
  offset: 0,
  last: 'B0',
};

interface SettingsStore extends Settings {
  update: (patch: Partial<Settings>) => void;
}

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (patch) => set(patch),
    }),
    { name: 'tehsore-settings', version: 1 },
  ),
);

export const getSettings = () => useSettings.getState();
