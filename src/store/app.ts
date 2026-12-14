import { create } from 'zustand';
import type { Lesson, Progress, Word } from '@/lib/types';
import type { GradeResult } from '@/lib/grade';
import { BUILTIN_LESSONS } from '@/lib/lesson/builtin';
import {
  extractJson,
  finishLines,
  LessonError,
  mergeLesson,
  normalizeLesson,
  toStored,
} from '@/lib/lesson/parse';
import * as store from '@/lib/db';
import { getSettings } from './settings';

export interface WordPopover {
  word: Word;
  rect: { left: number; top: number; bottom: number; width: number };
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
  popover: WordPopover | null;

  loadLibrary: () => Promise<void>;
  openLesson: (id: string) => Promise<void>;
  setIndex: (i: number) => void;
  setPlaying: (v: boolean) => void;
  setChecked: (v: boolean, feedback?: GradeResult | null) => void;
  setHint: (n: number) => void;
  saveScore: (i: number, score: number) => void;
  clearScore: (i: number) => void;
  showPopover: (p: WordPopover | null) => void;
  importText: (text: string, link: string, merge: boolean) => Promise<string>;
  restoreBackup: (text: string) => Promise<string>;
  changeSource: (url: string) => Promise<void>;
  removeLesson: (id: string) => Promise<void>;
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
  popover: null,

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
    set({ lesson, progress, index, playing: false, checked: false, feedback: null, hint: 0, popover: null });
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

  saveScore(i, score) {
    const { lesson, progress } = get();
    if (!lesson) return;
    const p = { ...progress, sc: { ...progress.sc, [i]: score } };
    set({ progress: p });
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

  showPopover: (popover) => set({ popover }),

  async importText(text, link, merge) {
    const raw = extractJson(text);
    if (store.isBackup(raw)) {
      const n = await store.importBackup(raw);
      await get().loadLibrary();
      return `Cadangan dipulihkan: ${n} pelajaran.`;
    }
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
    const bad = draft.lines.filter((l) => l.bad).length;
    if (bad) msg += `\n${bad} kalimat pecahan katanya tidak cocok dengan hanzi (ditandai !); tetap bisa dipakai tanpa arti per kata.`;
    if (draft.source.type !== 'tts' && draft.lines.every((l) => l.s == null))
      msg += '\nTidak ada timestamp, jadi teks tidak ikut bergerak dengan video.';
    if (/LANJUT\s*$/i.test(text.trim()))
      msg += '\nGemini menulis LANJUT: minta bagian berikutnya lalu impor lagi dengan judul yang sama.';
    await get().loadLibrary();
    await get().openLesson(id);
    return msg;
  },

  async restoreBackup(text) {
    const raw = extractJson(text);
    if (!store.isBackup(raw)) throw new LessonError('File ini bukan cadangan Teh Sore.');
    const n = await store.importBackup(raw);
    await get().loadLibrary();
    return `Cadangan dipulihkan: ${n} pelajaran.`;
  },

  async changeSource(url) {
    const { lesson, lessons } = get();
    if (!lesson || lesson.builtin) return;
    const stored = lessons.find((l) => l.id === lesson.id);
    if (!stored) return;
    await store.putLesson({ ...stored, source: { type: 'youtube', url } });
    await get().loadLibrary();
    await get().openLesson(lesson.id);
  },

  async removeLesson(id) {
    await store.deleteLesson(id);
    await get().loadLibrary();
    if (get().lesson?.id === id) await get().openLesson('B0');
  },
}));

export const getApp = () => useApp.getState();
