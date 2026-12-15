import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, Redo2, Timer, Undo2 } from 'lucide-react';
import { changed, history, ISSUE_TEXT, issues, nudge, push, redo, setAt, tap, undo, type Field, type History, type Span } from '@/lib/timing';
import { formatClock } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

const fmt = (x: number | null) => (x == null ? '—' : x.toFixed(2));

/**
 * Editor timestamp per kalimat: tap-to-sync (Spasi), geser ±0,1 dtk, isi dari waktu pemutar,
 * urungkan/ulangi. Masalah urutan/tumpang tindih hanya ditandai, tidak diperbaiki otomatis.
 */
export function TimingEditor() {
  const lesson = useApp((s) => s.lesson);
  const src = useApp((s) => s.src);
  const playing = useApp((s) => s.playing);
  const offset = useSettings((s) => s.offset);
  const app = useApp.getState();
  const initial = useMemo<Span[]>(() => (lesson?.lines ?? []).map((l) => ({ s: l.s, e: l.e })), [lesson]);
  const [h, setH] = useState<History<Span[]>>(() => history(initial));
  const [tapMode, setTapMode] = useState(false);
  const [p, setP] = useState(() => Math.max(0, initial.findIndex((x) => x.s == null)));
  const [now, setNow] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  const ts = h.now;
  const probs = useMemo(() => issues(ts), [ts]);
  const byLine = useMemo(() => {
    const m = new Map<number, string[]>();
    for (const x of probs) m.set(x.i, [...(m.get(x.i) ?? []), ISSUE_TEXT[x.kind]]);
    return m;
  }, [probs]);
  const dirty = changed(ts, initial);
  // Akhir ≤ awal tidak bisa diputar dengan benar: wajib dibetulkan dulu. Tumpang tindih cukup peringatan.
  const blocking = probs.filter((x) => x.kind === 'terbalik').length;
  const noMedia = src === 'tts' || !engine.hasAdapter;
  const time = () => engine.time() + offset;

  useEffect(() => {
    engine.editing = true;
    const id = setInterval(() => setNow(engine.time() + useSettings.getState().offset), 100);
    return () => {
      engine.editing = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    list.current?.querySelector(`[data-i="${p}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [p]);

  // Selalu dari keadaan terbaru (klik cepat beruntun tidak saling menimpa).
  const edit = (f: (t: Span[]) => Span[]) => setH((x) => push(x, f(x.now)));
  const doTap = () => {
    if (noMedia || p >= ts.length) return;
    const t = time();
    edit((x) => tap(x, p, t).ts);
    setP(Math.min(p + 1, ts.length));
  };
  const endPrev = () => {
    if (noMedia || p <= 0) return;
    const t = time();
    edit((x) => setAt(x, p - 1, 'e', t));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.matches('input, textarea')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      setH((x) => (e.shiftKey ? redo(x) : undo(x)));
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      setH(redo);
    } else if (e.key === ' ' && !t.matches('button')) {
      e.preventDefault();
      if (tapMode) doTap();
      else engine.rawToggle();
    } else if (e.key === ' ' && tapMode) {
      e.preventDefault();
      doTap();
    } else if (e.key === 'Enter' && tapMode) {
      e.preventDefault();
      endPrev();
    }
  };

  const close = () => (dirty ? setConfirm(true) : app.openPanel(null));
  const save = async () => {
    setBusy(true);
    try {
      app.notify(await app.saveTimes(ts));
      app.openPanel(null);
    } catch (e) {
      app.notify(`Gagal menyimpan: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  if (!lesson) return null;

  const cell = (i: number, f: Field) => (
    <div className="flex items-center gap-0.5">
      <Button variant="ghost" size="icon-sm" aria-label={`${f === 's' ? 'Awal' : 'Akhir'} kalimat ${i + 1} −0,1 detik`} onClick={() => edit((x) => nudge(x, i, f, -0.1))} disabled={ts[i][f] == null}>
        <Minus />
      </Button>
      <span className="num w-14 text-center text-[13px]">{fmt(ts[i][f])}</span>
      <Button variant="ghost" size="icon-sm" aria-label={`${f === 's' ? 'Awal' : 'Akhir'} kalimat ${i + 1} +0,1 detik`} onClick={() => edit((x) => nudge(x, i, f, 0.1))} disabled={ts[i][f] == null}>
        <Plus />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Isi ${f === 's' ? 'awal' : 'akhir'} kalimat ${i + 1} dengan waktu pemutar`}
        title="Isi dengan waktu pemutar sekarang"
        onClick={() => {
          const t = time();
          edit((x) => setAt(x, i, f, t));
        }}
        disabled={noMedia}
      >
        <Timer />
      </Button>
    </div>
  );

  return (
    <>
      <Dialog open onOpenChange={(v) => !v && close()}>
        <DialogContent className="flex max-h-[min(92dvh,860px)] flex-col gap-3 sm:max-w-[860px]" onKeyDown={onKey}>
          <DialogHeader>
            <DialogTitle className="text-[16px] font-semibold">Edit timestamp</DialogTitle>
            <DialogDescription className="text-[13px] text-pretty">
              {noMedia
                ? 'Editor butuh audio atau video. Pilih YouTube atau file lokal di dock, lalu buka lagi.'
                : 'Putar media, lalu tekan Spasi tepat saat tiap kalimat mulai (mode Tandai), atau geser per kalimat ±0,1 detik.'}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-subtle p-2">
            <Button variant="outline" size="sm" onClick={() => engine.rawToggle()} disabled={noMedia} aria-label={playing ? 'Jeda' : 'Putar'}>
              {playing ? <Pause /> : <Play />}
              <span className="num">{formatClock(Math.max(0, now))}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => engine.seekBy(-2)} disabled={noMedia}>
              −2 dtk
            </Button>
            <Button
              variant={tapMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTapMode((v) => !v)}
              disabled={noMedia}
              aria-pressed={tapMode}
              title="Spasi = awal kalimat berikutnya (dan akhir kalimat sebelumnya). Enter = akhiri kalimat sebelumnya saja."
            >
              Tandai {tapMode && <span className="num">#{Math.min(p + 1, ts.length)}</span>}
            </Button>
            <span className="ml-auto flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" onClick={() => setH(undo)} disabled={!h.past.length} aria-label="Urungkan (Ctrl+Z)" title="Urungkan (Ctrl+Z)">
                <Undo2 />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => setH(redo)} disabled={!h.future.length} aria-label="Ulangi (Ctrl+Y)" title="Ulangi (Ctrl+Y)">
                <Redo2 />
              </Button>
            </span>
          </div>
          {tapMode && (
            <p className="-mt-1 text-xs text-ink-2">
              <span className="kbd">Spasi</span> tandai awal kalimat #{Math.min(p + 1, ts.length)} · <span className="kbd">Enter</span> akhiri kalimat sebelumnya · klik nomor
              kalimat untuk memindah penanda.
            </p>
          )}

          <ol ref={list} className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-hairline bg-surface">
            {lesson.lines.map((l, i) => {
              const bad = byLine.get(i);
              return (
                <li
                  key={i}
                  data-i={i}
                  className={cn(
                    'grid grid-cols-[40px_minmax(0,1fr)] items-center gap-x-2 gap-y-1 border-b border-hairline px-2 py-2 last:border-0 md:grid-cols-[40px_minmax(0,1fr)_auto_auto]',
                    tapMode && i === p && 'bg-[color-mix(in_srgb,var(--accent-primary)_7%,transparent)]',
                  )}
                >
                  <button
                    type="button"
                    className="press num h-8 rounded-md text-xs font-semibold text-ink-2 hover:bg-subtle"
                    onClick={() => setP(i)}
                    title="Pindah penanda ke kalimat ini"
                    aria-label={`Penanda ke kalimat ${i + 1}`}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </button>
                  <div className="min-w-0">
                    <button
                      type="button"
                      className="press block max-w-full truncate rounded-sm text-left font-zh text-[15px] hover:text-accent-ink"
                      onClick={() => ts[i].s != null && engine.seekTo(Math.max(0, ts[i].s! - offset))}
                      title="Lompat ke awal kalimat ini"
                    >
                      {l.zh}
                    </button>
                    {bad && <p className="text-xs text-bad">{bad.join('; ')}</p>}
                  </div>
                  <div className="col-start-2 flex items-center gap-1 md:col-start-auto">
                    <span className="w-9 text-xs text-ink-2">Awal</span>
                    {cell(i, 's')}
                  </div>
                  <div className="col-start-2 flex items-center gap-1 md:col-start-auto">
                    <span className="w-9 text-xs text-ink-2">Akhir</span>
                    {cell(i, 'e')}
                  </div>
                </li>
              );
            })}
          </ol>

          <DialogFooter className="items-center gap-2 sm:justify-between">
            <p className="text-xs text-ink-2">
              <span className="num">{dirty}</span> kalimat berubah ·{' '}
              <span className={cn('num', probs.length && 'font-semibold text-bad')}>{probs.length}</span> perlu dicek
              {blocking > 0 && <span className="text-bad"> · betulkan akhir ≤ awal sebelum menyimpan</span>}
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={close}>
                Batal
              </Button>
              <Button onClick={() => void save()} disabled={!dirty || busy || lesson.builtin || blocking > 0}>
                {lesson.builtin ? 'Pelajaran bawaan' : 'Simpan'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Buang perubahan timestamp?</AlertDialogTitle>
            <AlertDialogDescription>{dirty} kalimat sudah diubah dan belum disimpan.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Kembali mengedit</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => app.openPanel(null)}>
              Buang
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
