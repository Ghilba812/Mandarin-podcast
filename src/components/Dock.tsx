import { useEffect, useRef, useState } from 'react';
import { ListEnd, Pause, Play, Repeat1, RotateCcw, RotateCw } from 'lucide-react';
import type { SourceType } from '@/lib/types';
import { formatClock, formatRate } from '@/lib/text';
import { SPEEDS } from '@/lib/tts';
import { engine } from '@/player/engine';
import type { AB } from '@/player/sync';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Segmented } from './Segmented';

const SOURCES: { value: SourceType; label: string; short: string }[] = [
  { value: 'youtube', label: 'YouTube', short: 'YouTube' },
  { value: 'file', label: 'Audio Lokal', short: 'Lokal' },
  { value: 'tts', label: 'Suara AI', short: 'AI' },
];

/** Dock audio di bawah layar: sumber, transport, timeline, kecepatan, Loop, Auto-scroll. */
export function Dock() {
  const playing = useApp((s) => s.playing);
  const src = useApp((s) => s.src);
  const ytUrl = useApp((s) => s.ytUrl);
  const fileKind = useApp((s) => s.fileKind);
  const { rate, loop, autoScroll, update } = useSettings();
  const dock = useRef<HTMLElement>(null);

  // Tinggi dock nyata (membungkus di layar sempit) → --dock-h.
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--dock-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const choose = (id: SourceType) => {
    engine.pauseAll();
    useApp.getState().setSrc(id);
  };

  const play = () => {
    const app = useApp.getState();
    if (src === 'file' && !fileKind) return app.openPanel('import', 'file');
    if (src === 'youtube' && !ytUrl) return app.openPanel('import', 'youtube');
    engine.toggle();
  };

  const tts = src === 'tts';

  return (
    <footer
      ref={dock}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom)]"
      aria-label="Pemutar"
    >
      <div className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] items-center gap-x-4 gap-y-1 px-3 py-2 md:h-16 md:grid-cols-[auto_minmax(0,1fr)_auto] md:px-4 md:py-0">
        <Segmented
          label="Sumber suara"
          size="sm"
          value={src}
          onChange={choose}
          options={SOURCES.map((s) => ({ value: s.value, label: s.short, aria: s.label, title: s.label }))}
          className="order-2 hidden md:order-none md:inline-flex"
        />

        <div className="flex min-w-0 items-center gap-1 md:gap-2">
          <Button variant="ghost" size="icon" onClick={() => engine.seekBy(-5)} aria-label={tts ? 'Kalimat sebelumnya' : 'Mundur 5 detik'} title={tts ? 'Kalimat sebelumnya' : '−5 detik'}>
            <RotateCcw />
          </Button>
          <button
            type="button"
            onClick={play}
            aria-label={playing ? 'Jeda (Spasi)' : 'Putar (Spasi)'}
            className="press grid size-11 shrink-0 place-items-center rounded-full bg-vermilion text-white hover:bg-[var(--accent-press)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion"
          >
            {playing ? <Pause className="size-5 fill-current" /> : <Play className="ml-0.5 size-5 fill-current" />}
          </button>
          <Button variant="ghost" size="icon" onClick={() => engine.seekBy(5)} aria-label={tts ? 'Kalimat berikutnya' : 'Maju 5 detik'} title={tts ? 'Kalimat berikutnya' : '+5 detik'}>
            <RotateCw />
          </Button>
          <Timeline />
        </div>

        <div className="flex items-center justify-between gap-1 md:justify-end">
          <Segmented
            label="Sumber suara"
            size="sm"
            value={src}
            onChange={choose}
            options={SOURCES.map((s) => ({ value: s.value, label: s.short, aria: s.label, title: s.label }))}
            className="md:hidden"
          />
          <div className="flex items-center gap-1">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="num h-10 px-2.5" aria-label={`Kecepatan ${formatRate(rate)}`}>
                  {formatRate(rate)}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" side="top" className="w-auto p-2">
                <div className="px-1 pb-2 text-xs font-semibold text-ink-2">Kecepatan</div>
                <Segmented
                  label="Kecepatan"
                  size="sm"
                  value={String(rate)}
                  onChange={(v) => update({ rate: Number(v) })}
                  options={SPEEDS.map((r) => ({ value: String(r), label: <span className="num">{formatRate(r)}</span> }))}
                />
              </PopoverContent>
            </Popover>
            <AbButton />
            <Button
              variant="ghost"
              size="sm"
              className="h-10 px-2.5 aria-pressed:bg-subtle aria-pressed:text-accent-ink"
              aria-pressed={loop}
              onClick={() => update({ loop: !loop })}
              title="Ulang kalimat aktif terus"
            >
              <Repeat1 />
              <span className="hidden xl:inline">Loop Kalimat</span>
              <span className="sr-only xl:hidden">Loop Kalimat</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-10 px-2.5 aria-pressed:bg-subtle aria-pressed:text-accent-ink"
              aria-pressed={autoScroll}
              onClick={() => update({ autoScroll: !autoScroll })}
              title="Gulir otomatis ke kalimat yang diputar"
            >
              <ListEnd />
              <span className="hidden xl:inline">Auto-Scroll</span>
              <span className="sr-only xl:hidden">Auto-Scroll</span>
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}

/** Timeline: detik untuk media, nomor kalimat untuk Suara AI. */
function Timeline() {
  const src = useApp((s) => s.src);
  const index = useApp((s) => s.index);
  const total = useApp((s) => s.lesson?.lines.length ?? 0);
  const [t, setT] = useState({ now: 0, dur: 0 });
  const [drag, setDrag] = useState<number | null>(null);
  const tts = src === 'tts';

  useEffect(() => {
    if (tts) return;
    const id = setInterval(() => {
      const now = engine.time();
      const dur = engine.duration();
      setT((p) => (Math.abs(p.now - now) < 0.2 && p.dur === dur ? p : { now, dur }));
    }, 250);
    return () => clearInterval(id);
  }, [tts]);

  if (tts) {
    const v = drag ?? index;
    return (
      <div className="flex min-w-0 flex-1 items-center gap-3 pl-1">
        <span className="num w-10 text-right text-xs text-ink-2">{v + 1}</span>
        <Slider
          aria-label="Kalimat"
          min={0}
          max={Math.max(0, total - 1)}
          step={1}
          value={[v]}
          onValueChange={([x]) => setDrag(x)}
          onValueCommit={([x]) => {
            setDrag(null);
            if (useApp.getState().playing) engine.playLine(x);
            else useApp.getState().setIndex(x);
          }}
          className="flex-1"
        />
        <span className="num w-10 text-xs text-ink-2">{total}</span>
      </div>
    );
  }

  const v = drag ?? t.now;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 pl-1">
      <span className="num w-11 text-right text-xs text-ink-2">{formatClock(v)}</span>
      <Slider
        aria-label="Posisi pemutaran"
        min={0}
        max={Math.max(1, t.dur)}
        step={0.1}
        value={[Math.min(v, Math.max(1, t.dur))]}
        disabled={!t.dur}
        onValueChange={([x]) => setDrag(x)}
        onValueCommit={([x]) => {
          setDrag(null);
          engine.seekTo(x);
        }}
        className="flex-1"
      />
      <span className="num w-11 text-xs text-ink-2">{formatClock(t.dur)}</span>
    </div>
  );
}

/** Loop A–B bebas untuk YouTube/file: klik 1 = A, klik 2 = B, klik 3 = mati. */
function AbButton() {
  const src = useApp((s) => s.src);
  const [ab, setAb] = useState<AB | null>(null);
  useEffect(() => engine.onAb(setAb), []);
  if (src === 'tts') return null;
  const label = !ab ? 'A–B' : ab.b == null ? `A ${formatClock(ab.a)} → B?` : `${formatClock(ab.a)}–${formatClock(ab.b)}`;
  const title = !ab ? 'Loop A–B: klik di titik awal' : ab.b == null ? 'Klik lagi di titik akhir' : 'Klik untuk mematikan loop A–B';
  return (
    <Button
      variant="ghost"
      size="sm"
      className="num h-10 px-2.5 text-xs aria-pressed:bg-subtle aria-pressed:text-accent-ink"
      aria-pressed={!!ab}
      onClick={() => engine.abStep()}
      title={title}
      aria-label={title}
    >
      {label}
    </Button>
  );
}
