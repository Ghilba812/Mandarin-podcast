/** Satu kata: [hanzi, pinyin, arti]. Tanda baca cukup [hanzi]. */
export type Word = string[];

export interface Line {
  /** Detik mulai (null = belum bertimestamp / pelajaran TTS). */
  s: number | null;
  /** Detik selesai. Diisi otomatis dari `s` kalimat berikutnya bila kosong. */
  e: number | null;
  zh: string;
  py: string;
  tr: string;
  note?: string;
  /** Nomor paragraf (opsional). Kalimat berurutan dengan nomor sama = satu paragraf. */
  group?: number;
  w: Word[];
  /** Pecahan kata tidak cocok dengan `zh` → arti per kata tidak ditampilkan. */
  bad?: boolean;
  /** Timestamp lebih kecil dari kalimat sebelumnya. */
  back?: boolean;
}

export type SourceType = 'youtube' | 'file' | 'tts';

export interface LessonSource {
  type: SourceType;
  url?: string;
  name?: string;
}

export interface Lesson {
  id: string;
  v: 1;
  title: string;
  level?: string;
  summary?: string;
  source: LessonSource;
  lines: Line[];
  added?: number;
  builtin?: boolean;
  /** Diisi aplikasi: pengguna sudah memeriksa isi buatan AI. Tidak perlu ada di JSON impor. */
  reviewed?: boolean;
}

export interface Progress {
  /** Kalimat terakhir yang dibuka. */
  i: number;
  /** Skor mode Tulis per indeks kalimat (0–100). */
  sc: Record<number, number>;
}

export type Mode = 'dengar' | 'baca' | 'tulis';
export type AnswerType = 'py' | 'hz';
