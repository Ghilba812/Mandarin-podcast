import { create } from 'zustand';
import type { Lesson, Line, Progress, SourceType, Word } from '@/lib/types';
import { makeVocab, review, type VocabItem } from '@/lib/vocab';
import { today, youtubeId } from '@/lib/text';
import { applyTimes, type AlignResult } from '@/lib/subtitle';
import { markOnSave, setMark, type Marks, type Mastery } from '@/lib/mastery';
import type { GradeResult } from '@/lib/grade';
import { BUILTIN_LESSONS } from '@/lib/lesson/builtin';
import {
  extractJson,
  finishLines,
  LessonError,
  mergeLesson,
  toStored,
} from '@/lib/lesson/parse';
import * as store from '@/lib/db';
import { summarize, type Backup, type RestoreMode } from '@/lib/backup';
import type { Span } from '@/lib/timing';
import { replaceLine } from '@/lib/lesson/edit';
import { track, useActivity } from './activity';
import type { ImportPreview } from '@/lib/lesson/preview';
import { getSettings, restoreSettings } from './settings';

/** Kata yang diklik (panel kata). */
export interface WordPick {
  word: Word;
  /** Indeks kalimat asal. */
  line: number;
}

export type Panel = 'library' | 'import' | 'vocab' | 'timing' | 'edit' | null;
export type ImportTab = 'json' | 'youtube' | 'file' | 'sync';

export interface Toast {
  text: string;
  id: number;
  action?: { label: string; run: () => void };
}

interface AppState {
  lessons: Lesson[];
  /** Pelajaran aktif, sudah lewat finishLines. */
  lesson: Lesson | null;
  progress: Progress;
  index: number;
  playing: boolean;
  /** Mode Tulis: jawaban kalimat aktif sudah dicek. */
  checked: boolean;
  feedback: GradeResult | null;
  hint: number;
  /** Mode Tulis: sedang mengerjakan antrean ulang (kalimat < 80%). */
  retry: boolean;
  picked: WordPick | null;
  /** Sumber suara yang sedang dipakai untuk pelajaran ini. */
  src: SourceType;
  /** Link YouTube untuk pelajaran ini ('' bila belum ada). */
  ytUrl: string;
  /** Naik setiap file lokal diganti, supaya pemutar file dimuat ulang. */
  mediaRev: number;
  /** Jenis file lokal yang termuat; null = belum ada file. */
  fileKind: 'audio' | 'video' | null;
  vocab: VocabItem[];
  /** Status penguasaan kata (selain "baru"). */
  marks: Marks;
  /** Skor mode Tulis sejak pelajaran dibuka (akurasi sesi). */
  session: number[];
  /** Kalimat (indeks awal kartu) yang artinya dibuka di mode Baca. */
  openTr: number[];
  /** Kolom kanan (Media + Inspektur) terbuka di layar < 1024 px. */
  drawer: boolean;
  panel: Panel;
  importTab: ImportTab;
  toast: Toast | null;

  loadLibrary: () => Promise<void>;
  openLesson: (id: string) => Promise<void>;
  setIndex: (i: number) => void;
  setPlaying: (v: boolean) => void;
  setChecked: (v: boolean, feedback?: GradeResult | null) => void;
  setHint: (n: number) => void;
  setRetry: (v: boolean) => void;
  saveScore: (i: number, score: number) => void;
  clearScore: (i: number) => void;
  pick: (p: WordPick | null) => void;
  importText: (text: string, link: string, merge: boolean) => Promise<string>;
  /** Periksa JSON pelajaran tanpa menyimpan (langkah pratinjau impor). */
  previewText: (text: string, link: string, merge: boolean) => Promise<ImportPreview>;
  /** Baca dan periksa file cadangan (tanpa mengubah data). */
  readBackup: (text: string) => Backup;
  /** Pulihkan cadangan; kembalikan ringkasan hasil. */
  restoreBackup: (b: Backup, mode: RestoreMode, withSettings: boolean) => Promise<string>;
  setSrc: (src: SourceType) => void;
  /** Pasang video YouTube untuk pelajaran aktif. Mengembalikan pesan galat atau null. */
  loadYouTube: (url: string) => Promise<string | null>;
  setMedia: (file: File) => Promise<void>;
  setFileKind: (k: 'audio' | 'video' | null) => void;
  removeLesson: (id: string) => Promise<void>;
  loadVocab: () => Promise<void>;
  /** Simpan kata dari kalimat `line` pelajaran aktif, atau hapus bila sudah ada. */
  toggleVocab: (word: Word, line: number) => Promise<void>;
  removeVocab: (hz: string) => Promise<void>;
  reviewVocab: (hz: string, ok: boolean) => Promise<void>;
  loadMarks: () => Promise<void>;
  setMastery: (hz: string, m: Mastery) => Promise<void>;
  toggleTr: (from: number) => void;
  /** Pasang timestamp hasil Sinkronkan dari subtitle ke pelajaran aktif dan simpan. */
  applySync: (times: AlignResult['times']) => Promise<string>;
  /** Simpan hasil editor timestamp (s/e per kalimat, apa adanya). */
  saveTimes: (spans: Span[]) => Promise<string>;
  /** Kalimat yang sedang disunting (panel 'edit'). */
  editIndex: number;
  openEdit: (i: number) => void;
  /** Simpan suntingan satu kalimat; toast berisi Urungkan. */
  editLine: (i: number, line: Line) => Promise<string | null>;
  setReviewed: (id: string, v: boolean) => Promise<void>;
  setDrawer: (v: boolean) => void;
  openPanel: (p: Panel, tab?: ImportTab) => void;
  notify: (text: string, action?: Toast['action']) => void;
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function saveProgressSoon(id: string, p: Progress) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void store.putProgress(id, p).catch(() => {}), 400);
}

export const useApp = create<AppState>()((set, get) => ({
  lessons: BUILTIN_LESSONS,
  lesson: null,
  progress: { i: 0, sc: {} },
  index: 0,
  playing: false,
  checked: false,
  feedback: null,
  hint: 0,
  retry: false,
  editIndex: 0,
  picked: null,
  src: 'tts',
  ytUrl: '',
  mediaRev: 0,
  fileKind: null,
  vocab: [],
  marks: {},
  session: [],
  openTr: [],
  drawer: false,
  panel: null,
  importTab: 'json',
  toast: null,

  async loadLibrary() {
    let mine: Lesson[] = [];
    try {
      mine = await store.listLessons();
    } catch {
      /* IndexedDB tidak tersedia (mode privat) */
    }
    set({ lessons: [...BUILTIN_LESSONS, ...mine] });
  },

  async openLesson(id) {
    const found = get().lessons.find((l) => l.id === id) ?? get().lessons[0];
    const lesson = finishLines(found);
    let progress: Progress = { i: 0, sc: {} };
    try {
      progress = await store.getProgress(lesson.id);
    } catch {
      /* abaikan */
    }
    const index = Math.min(progress.i ?? 0, lesson.lines.length - 1);
    getSettings().update({ last: lesson.id });
    const ytUrl = youtubeId(lesson.source.url) ? (lesson.source.url ?? '') : '';
    set({
      lesson,
      progress,
      index,
      playing: false,
      checked: false,
      feedback: null,
      hint: 0,
      retry: false,
      picked: null,
      src: lesson.source.type,
      ytUrl,
      fileKind: null,
      session: [],
      openTr: [],
    });
  },

  setIndex(i) {
    const { lesson, progress } = get();
    if (!lesson) return;
    const index = Math.max(0, Math.min(lesson.lines.length - 1, i));
    const p = { ...progress, i: index };
    set({ index, progress: p, checked: false, feedback: null, hint: 0 });
    saveProgressSoon(lesson.id, p);
  },

  setPlaying: (playing) => set({ playing }),
  setChecked: (checked, feedback = null) => set({ checked, feedback }),
  setHint: (hint) => set({ hint }),
  setRetry: (retry) => set({ retry }),

  saveScore(i, score) {
    const { lesson, progress } = get();
    if (!lesson) return;
    const p = { ...progress, sc: { ...progress.sc, [i]: score } };
    set({ progress: p, session: [...get().session, score] });
    track({ dict: 1, good: score >= 80 ? 1 : 0 });
    saveProgressSoon(lesson.id, p);
  },

  clearScore(i) {
    const { lesson, progress } = get();
    if (!lesson || progress.sc[i] == null) return;
    const sc = { ...progress.sc };
    delete sc[i];
    const p = { ...progress, sc };
    set({ progress: p });
    saveProgressSoon(lesson.id, p);
  },

  pick: (picked) => set({ picked }),

  async previewText(text, link, merge) {
    const raw = extractJson(text);
    if (store.isBackup(raw))
      throw new LessonError('Ini file cadangan, bukan pelajaran. Pulihkan lewat Pustaka › Pulihkan cadangan supaya bisa dilihat dulu.');
    const [{ normalizeLesson }, { previewDraft }] = await Promise.all([import('@/lib/lesson/validate'), import('@/lib/lesson/preview')]);
    return previewDraft(normalizeLesson(raw, link), get().lessons, merge);
  },

  async importText(text, link, merge) {
    const raw = extractJson(text);
    if (store.isBackup(raw))
      throw new LessonError('Ini file cadangan, bukan pelajaran. Pulihkan lewat Pustaka › Pulihkan cadangan supaya bisa dilihat dulu.');
    const { normalizeLesson } = await import('@/lib/lesson/validate');
    const draft = normalizeLesson(raw, link);
    const same = merge ? get().lessons.find((l) => !l.builtin && l.title === draft.title) : undefined;
    let id: string;
    let msg: string;
    if (same) {
      const { lesson, added } = mergeLesson(same, draft, !!link.trim());
      await store.putLesson(toStored(lesson));
      id = lesson.id;
      msg = `Digabung ke "${lesson.title}": +${added} kalimat (total ${lesson.lines.length}).`;
    } else {
      id = `L${Date.now()}`;
      await store.putLesson({ ...draft, id, added: Date.now() });
      msg = `Pelajaran "${draft.title}" ditambahkan: ${draft.lines.length} kalimat.`;
    }
    if (/LANJUT\s*$/i.test(text.trim()))
      msg += '\nGemini menulis LANJUT: minta bagian berikutnya lalu impor lagi dengan judul yang sama.';
    await get().loadLibrary();
    await get().openLesson(id);
    return msg;
  },

  readBackup(text) {
    const raw = extractJson(text);
    if (!store.isBackup(raw)) throw new LessonError('File ini bukan cadangan Teh Sore.');
    return raw;
  },

  async restoreBackup(b, mode, withSettings) {
    const plan = await store.importBackup(b, mode);
    if (withSettings && b.settings) restoreSettings(b.settings);
    await get().loadLibrary();
    await get().loadVocab();
    await get().loadMarks();
    await useActivity.getState().load();
    const cur = get().lesson?.id;
    const still = get().lessons.find((l) => l.id === cur) ? cur : get().lessons[0]?.id;
    if (still) await get().openLesson(still);
    return `Cadangan ${plan.date} dipulihkan (${mode === 'replace' ? 'ganti semua' : 'gabung'}).\n${summarize(plan)}`;
  },

  setSrc(src) {
    if (src === get().src) return;
    set({ src, playing: false });
  },

  async loadYouTube(url) {
    const u = url.trim();
    if (!youtubeId(u)) return 'Link YouTube tidak dikenali. Contoh: https://www.youtube.com/watch?v=abc123XYZ_0';
    const { lesson, lessons } = get();
    if (!lesson) return null;
    set({ ytUrl: u, src: 'youtube', playing: false, lesson: { ...lesson, source: { ...lesson.source, url: u } } });
    const stored = lessons.find((l) => l.id === lesson.id);
    if (stored && !stored.builtin) {
      const next = { ...stored, source: { ...stored.source, url: u } };
      set({ lessons: lessons.map((l) => (l.id === next.id ? next : l)) });
      await store.putLesson(next).catch(() => {});
    }
    return null;
  },

  async setMedia(file) {
    const { lesson } = get();
    if (!lesson) return;
    await store.putMedia(lesson.id, file).catch(() => {});
    set((s) => ({ mediaRev: s.mediaRev + 1, src: 'file', playing: false }));
  },

  setFileKind: (fileKind) => set({ fileKind }),

  async removeLesson(id) {
    await store.deleteLesson(id);
    await get().loadLibrary();
    if (get().lesson?.id === id) await get().openLesson('B0');
  },

  async loadVocab() {
    try {
      set({ vocab: await store.listVocab() });
    } catch {
      /* IndexedDB tidak tersedia */
    }
  },

  async toggleVocab(word, line) {
    const { lesson, vocab } = get();
    const hz = word[0];
    if (vocab.some((v) => v.hz === hz)) return get().removeVocab(hz);
    if (!lesson) return;
    const l = lesson.lines[line];
    const item = makeVocab(word, { lesson, line, zh: l?.zh ?? '', tr: l?.tr ?? '', s: l?.s ?? null }, today());
    const marks = markOnSave(get().marks, hz);
    if (marks !== get().marks) void store.putMastery(hz, 'belajar').catch(() => {});
    set({ vocab: [item, ...vocab], marks });
    get().notify(`Disimpan ke kosakata: ${hz}`);
    await store.putVocab(item).catch(() => get().notify('Gagal menyimpan ke browser.'));
  },

  async removeVocab(hz) {
    set({ vocab: get().vocab.filter((v) => v.hz !== hz) });
    get().notify(`Dihapus dari kosakata: ${hz}`);
    await store.deleteVocab(hz).catch(() => {});
  },

  async reviewVocab(hz, ok) {
    const item = get().vocab.find((v) => v.hz === hz);
    if (!item) return;
    const next = review(item, ok, today());
    track({ cards: 1 });
    set({ vocab: get().vocab.map((v) => (v.hz === hz ? next : v)) });
    await store.putVocab(next).catch(() => {});
  },

  async loadMarks() {
    try {
      if (!getSettings().marksMigrated) {
        const changed = await store.migrateVocabMarks();
        getSettings().update({ marksMigrated: true });
        if (changed.length)
          get().notify(`${changed.length} kata lama di Bank Kata ditandai Belajar (sebelumnya belum punya status). Bisa diubah di Inspektur Kata.`);
      }
      set({ marks: await store.listMastery() });
    } catch {
      /* IndexedDB tidak tersedia */
    }
  },

  async setMastery(hz, m) {
    set({ marks: setMark(get().marks, hz, m) });
    await store.putMastery(hz, m).catch(() => {});
  },

  toggleTr(from) {
    const o = get().openTr;
    set({ openTr: o.includes(from) ? o.filter((x) => x !== from) : [...o, from] });
  },

  openEdit(i) {
    set({ editIndex: i, panel: 'edit' });
  },

  async editLine(i, line) {
    const { lesson, lessons } = get();
    if (!lesson) return 'Belum ada pelajaran yang dibuka.';
    if (lesson.builtin) return 'Pelajaran bawaan tidak bisa diubah. Unduh JSON-nya lalu impor sebagai pelajaran sendiri.';
    const before = lesson.lines[i];
    if (!before) return 'Kalimat tidak ditemukan.';
    const next = finishLines(replaceLine(lesson, i, line));
    const stored = toStored(next);
    await store.putLesson(stored);
    set({ lesson: next, lessons: lessons.map((l) => (l.id === next.id ? stored : l)) });
    const id = lesson.id;
    get().notify(`Kalimat #${i + 1} disimpan.`, {
      label: 'Urungkan',
      run: () => {
        if (get().lesson?.id === id) void get().editLine(i, before);
      },
    });
    return null;
  },

  async setReviewed(id, v) {
    const l = get().lessons.find((x) => x.id === id);
    if (!l || l.builtin) return;
    const stored = { ...l, reviewed: v };
    await store.putLesson(stored);
    const cur = get().lesson;
    set({ lessons: get().lessons.map((x) => (x.id === id ? stored : x)), lesson: cur?.id === id ? { ...cur, reviewed: v } : cur });
  },

  async saveTimes(spans) {
    const { lesson, lessons, src } = get();
    if (!lesson) return 'Belum ada pelajaran yang dibuka.';
    if (lesson.builtin) return 'Pelajaran bawaan tidak bisa diubah. Unduh JSON-nya lalu impor sebagai pelajaran sendiri.';
    if (spans.length !== lesson.lines.length) return 'Jumlah kalimat berubah sejak editor dibuka. Buka ulang editornya.';
    const lines = lesson.lines.map((l, i) => ({ ...l, s: spans[i].s, e: spans[i].e }));
    // Pelajaran TTS yang kini diberi timestamp dari media: catat jenis sumbernya agar timestamp dipakai.
    const switched = lesson.source.type === 'tts' && src !== 'tts';
    const source = switched ? { ...lesson.source, type: src } : lesson.source;
    const next = finishLines({ ...lesson, source, lines });
    const stored = toStored(next);
    await store.putLesson(stored);
    set({ lesson: next, lessons: lessons.map((l) => (l.id === next.id ? stored : l)) });
    const n = spans.filter((x) => x.s != null).length;
    return `Timestamp disimpan: ${n} dari ${spans.length} kalimat bertimestamp.${switched ? ` Sumber pelajaran dicatat sebagai ${src === 'youtube' ? 'YouTube' : 'file lokal'}.` : ''}`;
  },

  async applySync(times) {
    const { lesson, lessons } = get();
    if (!lesson) return 'Belum ada pelajaran yang dibuka.';
    if (lesson.builtin) return 'Pelajaran bawaan tidak bisa diubah. Unduh JSON-nya lalu impor sebagai pelajaran sendiri.';
    const next = finishLines({ ...lesson, lines: applyTimes(lesson.lines, times) });
    const stored = toStored(next);
    await store.putLesson(stored);
    set({ lesson: next, lessons: lessons.map((l) => (l.id === next.id ? stored : l)) });
    const n = times.filter(Boolean).length;
    let msg = `Timestamp diperbarui: ${n} dari ${lesson.lines.length} kalimat.`;
    if (getSettings().offset) {
      getSettings().update({ offset: 0 });
      msg += '\nGeser timestamp dikembalikan ke 0.';
    }
    return msg;
  },
  setDrawer: (drawer) => set({ drawer }),
  openPanel: (panel, tab) => set(tab ? { panel, importTab: tab } : { panel }),

  notify(text, action) {
    set({ toast: { text, id: Date.now(), action } });
  },
}));

export const getApp = () => useApp.getState();
