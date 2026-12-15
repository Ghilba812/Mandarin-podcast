import { getApp, useApp } from '@/store/app';
import { getSettings, useSettings } from '@/store/settings';
import { hasTimes } from '@/lib/lesson/parse';
import { cancelSpeech, say, ttsRate } from '@/lib/tts';
import { abJump, abStep, effective, lineDur, isControlled, locate, type AB } from './sync';
import type { MediaAdapter } from './types';

const TICK_MS = 100;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Sumber aktif memakai suara mesin. */
const isTts = () => getApp().src === 'tts';
/** Pelajaran aktif bisa disinkronkan dengan media (bukan TTS, ada timestamp). */
function timed(): boolean {
  const { lesson } = getApp();
  return !!lesson && !isTts() && hasTimes(lesson.lines);
}

/**
 * Mesin pemutaran: menghubungkan pemutar (YouTube/media/TTS) dengan kalimat aktif.
 * - Media: tiap 100 ms membaca waktu, menyorot kalimat, menangani ulang/jeda/berhenti.
 * - TTS: membacakan kalimat satu per satu.
 * Satu instance global (`engine`); komponen Stage memanggil attach/detach.
 */
class PlaybackEngine {
  private adapter: MediaAdapter | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private repLeft = 0;
  private ended = -1;
  private coolUntil = 0;
  private waiting = false;
  /** Editor timestamp terbuka: engine tidak memindah kalimat/menjeda sendiri. */
  editing = false;
  /** Loop A–B aktif (media saja); mengalahkan logika per kalimat. */
  private ab: AB | null = null;
  private abSubs = new Set<(ab: AB | null) => void>();
  private ttsRun = 0;
  private autoplay = false;

  constructor() {
    useApp.subscribe((s, prev) => {
      if (s.lesson?.id !== prev.lesson?.id) this.onLessonChanged();
      else if (s.src !== prev.src) this.stopTts();
    });
    useSettings.subscribe((s, prev) => {
      if (s.rate !== prev.rate) this.adapter?.setRate(s.rate);
      if (s.rep !== prev.rep || s.mode !== prev.mode) this.repLeft = effective(s).rep - 1;
    });
  }

  attach(adapter: MediaAdapter) {
    this.detach();
    this.adapter = adapter;
    adapter.setRate(getSettings().rate);
    this.timer = setInterval(() => this.tick(), TICK_MS);
    if (this.autoplay) {
      this.autoplay = false;
      this.playLine(0);
    }
  }

  detach() {
    clearInterval(this.timer);
    this.timer = undefined;
    this.adapter?.destroy();
    this.adapter = null;
    this.waiting = false;
    if (this.ab) this.setAb(null);
  }

  get hasAdapter() {
    return !!this.adapter;
  }

  private onLessonChanged() {
    if (this.ab) this.setAb(null);
    this.stopTts();
    this.resetLine();
    const l = getApp().lesson;
    if (this.autoplay && l && isTts()) {
      this.autoplay = false;
      setTimeout(() => this.playLine(0), 300);
    }
  }

  private resetLine(fromSync = false) {
    this.repLeft = effective(getSettings()).rep - 1;
    this.ended = -1;
    if (!fromSync) this.coolUntil = Date.now() + 400;
  }

  private goto(i: number, fromSync = false) {
    getApp().setIndex(i);
    this.resetLine(fromSync);
  }

  private tick() {
    const { lesson, index, playing } = getApp();
    const a = this.adapter;
    if (a && this.ab && !this.editing) {
      const to = abJump(this.ab, a.time());
      if (to != null) a.seek(to);
      if (lesson && timed()) {
        const k = locate(lesson.lines, a.time() + getSettings().offset);
        if (k >= 0 && k !== index) this.goto(k, true);
      }
      return;
    }
    if (!a || !lesson || !timed() || this.waiting || this.editing) return;
    const set = getSettings();
    const t = a.time() + set.offset;
    const line = lesson.lines[index];

    if (!isControlled(set)) {
      const k = locate(lesson.lines, t);
      if (k >= 0 && k !== index) this.goto(k, true);
      return;
    }
    if (!line || line.s == null || line.e == null) return;
    if (Date.now() < this.coolUntil) return;
    // Pengguna menggeser video sendiri → ikuti.
    if (t < line.s - 0.6 || t > line.e + 1.2) {
      const k = locate(lesson.lines, t);
      if (k >= 0 && k !== index) {
        this.goto(k, true);
        return;
      }
    }
    if (playing && t >= line.e - 0.06 && this.ended !== index) {
      this.ended = index;
      this.lineEnd();
    }
  }

  private lineEnd() {
    const a = this.adapter;
    const { lesson, index } = getApp();
    if (!a || !lesson) return;
    const set = getSettings();
    const line = lesson.lines[index];
    const eff = effective(set, lineDur(line, set.rate));
    if (set.loop || this.repLeft > 0) {
      if (!set.loop) this.repLeft--;
      this.coolUntil = Date.now() + 500;
      this.ended = -1;
      a.seek((line.s ?? 0) - set.offset);
      return;
    }
    if (eff.stop) {
      a.pause();
      return;
    }
    const advance = () => {
      if (index < lesson.lines.length - 1) this.goto(index + 1, true);
      else {
        a.pause();
        void this.lessonEnd();
      }
    };
    if (eff.gap > 0) {
      a.pause();
      this.waiting = true;
      setTimeout(() => {
        this.waiting = false;
        if (this.adapter !== a) return;
        advance();
        this.coolUntil = Date.now() + 400;
        a.play();
      }, eff.gap * 1000);
    } else advance();
  }

  /** Lompat ke kalimat `i` dan putar. */
  playLine(i: number) {
    const { lesson } = getApp();
    if (!lesson) return;
    const idx = Math.max(0, Math.min(lesson.lines.length - 1, i));
    this.goto(idx);
    if (isTts()) {
      void this.ttsLoop();
      return;
    }
    const a = this.adapter;
    const line = lesson.lines[idx];
    if (!a || !timed() || line.s == null) return;
    this.coolUntil = Date.now() + 500;
    this.ended = -1;
    a.seek(line.s - getSettings().offset);
    a.play();
  }

  toggle() {
    const { lesson, playing, index } = getApp();
    if (!lesson) return;
    if (isTts()) {
      if (playing) this.stopTts();
      else void this.ttsLoop();
      return;
    }
    const a = this.adapter;
    if (!a) return;
    if (playing) return a.pause();
    if (isControlled(getSettings()) && this.ended === index) return this.playLine(index);
    a.play();
  }

  next() {
    this.playLine(getApp().index + 1);
  }
  prev() {
    this.playLine(getApp().index - 1);
  }
  replay() {
    this.playLine(getApp().index);
  }

  /** Hentikan semua suara (dipakai sebelum "Dengar kata"). */
  pauseAll() {
    this.adapter?.pause();
    this.stopTts();
  }

  /** Geser ±detik. Untuk suara mesin: pindah satu kalimat. */
  seekBy(d: number) {
    if (isTts()) return d < 0 ? this.prev() : this.next();
    const a = this.adapter;
    if (!a) return;
    this.coolUntil = Date.now() + 300;
    this.ended = -1;
    a.seek(Math.max(0, a.time() + d));
  }

  /** Lompat ke detik `t` (scrubber). */
  seekTo(t: number) {
    const a = this.adapter;
    if (!a) return;
    this.coolUntil = Date.now() + 300;
    this.ended = -1;
    a.seek(Math.max(0, t));
  }

  /** Tombol A–B: tandai A, tandai B, matikan. Waktu = posisi media (tanpa offset). */
  abStep() {
    if (!this.adapter || isTts()) return;
    this.setAb(abStep(this.ab, this.adapter.time()));
  }
  clearAb() {
    this.setAb(null);
  }
  private setAb(ab: AB | null) {
    this.ab = ab;
    for (const f of this.abSubs) f(ab);
  }
  onAb(f: (ab: AB | null) => void) {
    this.abSubs.add(f);
    return () => void this.abSubs.delete(f);
  }

  /** Putar/jeda media tanpa logika kalimat (editor timestamp). */
  rawToggle() {
    const a = this.adapter;
    if (!a) return;
    if (getApp().playing) a.pause();
    else a.play();
  }

  /** Posisi pemutar, detik (0 bila tidak ada media). */
  time() {
    return this.adapter?.time() ?? 0;
  }
  duration() {
    return this.adapter?.duration() ?? 0;
  }

  /** Bacakan teks dengan suara mesin (tombol Dengar / Lafalkan); pemutar lain dijeda. */
  speak(text: string, rate = ttsRate(getSettings().rate)) {
    this.pauseAll();
    void say(text, 'zh-CN', rate);
  }

  private async ttsLoop() {
    const id = ++this.ttsRun;
    cancelSpeech();
    getApp().setPlaying(true);
    while (this.ttsRun === id) {
      const { lesson, index } = getApp();
      if (!lesson) return;
      const set = getSettings();
      const line = lesson.lines[index];
      const eff = effective(set, lineDur(line, ttsRate(set.rate)));
      for (let k = 0; k < eff.rep && this.ttsRun === id; k++) {
        await say(line.zh, 'zh-CN', ttsRate(set.rate));
        if (k < eff.rep - 1) await wait(600);
      }
      if (this.ttsRun !== id) return;
      if (eff.sayTr && line.tr) {
        await wait(300);
        await say(line.tr, 'id-ID', 1);
        if (this.ttsRun !== id) return;
      }
      if (eff.stop) return this.stopTts();
      await wait(Math.max(400, eff.gap * 1000));
      if (this.ttsRun !== id) return;
      if (getSettings().loop) continue;
      if (index < lesson.lines.length - 1) this.goto(index + 1);
      else {
        this.stopTts();
        return void this.lessonEnd();
      }
    }
  }

  private stopTts() {
    this.ttsRun++;
    cancelSpeech();
    if (isTts()) getApp().setPlaying(false);
  }

  private async lessonEnd() {
    if (!getSettings().autoNext) return;
    const { lessons, lesson } = getApp();
    const k = lessons.findIndex((l) => l.id === lesson?.id);
    const next = lessons[k + 1];
    if (!next) return;
    this.autoplay = true;
    await getApp().openLesson(next.id);
  }
}

export const engine = new PlaybackEngine();
