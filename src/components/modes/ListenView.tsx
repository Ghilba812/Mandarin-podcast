import { ChevronLeft, ChevronRight, Languages, RotateCcw } from 'lucide-react';
import type { Lesson } from '@/lib/types';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Segmented } from '../Segmented';
import { Words } from '../Words';

/** Mode Dengar: panggung tenang dengan satu kalimat besar + kontrol dengar pasif. */
export function ListenView({ lesson }: { lesson: Lesson }) {
  const index = useApp((s) => s.index);
  const marks = useApp((s) => s.marks);
  const picked = useApp((s) => s.picked);
  const s = useSettings();
  const line = lesson.lines[index];
  const prev = lesson.lines[index - 1];
  const next = lesson.lines[index + 1];
  if (!line) return null;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-52px-var(--dock-h)-48px)] max-w-[760px] flex-col">
      <div className="flex items-center justify-between px-1 pt-2 text-xs font-medium text-ink-2">
        <span className="truncate">{lesson.title}</span>
        <span className="num shrink-0">
          {String(index + 1).padStart(2, '0')} / {String(lesson.lines.length).padStart(2, '0')}
        </span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
        {prev && (
          <button
            type="button"
            onClick={() => engine.prev()}
            className="press zh py-off max-w-full truncate rounded-md px-2 text-[17px] text-ink-2/70 hover:text-ink-2"
            aria-label="Kalimat sebelumnya"
          >
            {prev.zh}
          </button>
        )}
        <p
          className={cn('zh text-[30px] text-balance md:text-[40px]', s.pinyin === 'off' && 'py-off')}
          aria-live="polite"
        >
          <Words
            line={line}
            at={index}
            marks={marks}
            pinyin={s.pinyin}
            picked={picked?.line === index ? line.w.findIndex((w) => w[0] === picked.word[0]) : -1}
          />
        </p>
        <div className="reveal" data-open={s.listenTr && !!line.tr} aria-hidden={!s.listenTr}>
          <div>
            <p className="max-w-[56ch] text-[16px] text-pretty text-ink-2">{line.tr}</p>
          </div>
        </div>
        {next && (
          <button
            type="button"
            onClick={() => engine.next()}
            className="press zh py-off max-w-full truncate rounded-md px-2 text-[17px] text-ink-2/70 hover:text-ink-2"
            aria-label="Kalimat berikutnya"
          >
            {next.zh}
          </button>
        )}
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => engine.prev()} aria-label="Kalimat sebelumnya (←)">
            <ChevronLeft />
          </Button>
          <Button variant="outline" onClick={() => engine.replay()}>
            <RotateCcw /> Ulang <span className="kbd">R</span>
          </Button>
          <Button
            variant="ghost"
            onClick={() => s.update({ listenTr: !s.listenTr })}
            aria-pressed={s.listenTr}
            className="aria-pressed:text-accent-ink"
          >
            <Languages /> Arti
          </Button>
          <Button variant="ghost" size="icon" onClick={() => engine.next()} aria-label="Kalimat berikutnya (→)">
            <ChevronRight />
          </Button>
        </div>
      </div>

      <section
        aria-label="Pengaturan dengar"
        className="mb-4 grid gap-x-8 gap-y-4 rounded-xl border border-hairline bg-surface p-5 sm:grid-cols-2"
      >
        <Field label="Ulang kalimat">
          <Segmented
            label="Ulang kalimat"
            size="sm"
            value={String(s.rep)}
            onChange={(v) => s.update({ rep: Number(v) })}
            options={[1, 2, 3].map((n) => ({ value: String(n), label: <span className="num">{n}×</span> }))}
          />
        </Field>
        <Field label="Jeda antar-kalimat">
          <div className="flex w-44 items-center gap-3">
            <Slider
              aria-label="Jeda antar-kalimat"
              min={0}
              max={5}
              step={0.5}
              value={[s.gap]}
              onValueChange={([v]) => s.update({ gap: v })}
            />
            <span className="num w-9 text-right text-xs text-ink-2">{s.gap.toFixed(1)}s</span>
          </div>
        </Field>
        <Field label="Shadowing: jeda untuk menirukan (1,2× panjang kalimat)">
          <Switch checked={s.shadow} onCheckedChange={(v) => s.update({ shadow: v })} aria-label="Shadowing" />
        </Field>
        <Field label="Bacakan arti (Suara AI)">
          <Switch checked={s.sayTr} onCheckedChange={(v) => s.update({ sayTr: v })} aria-label="Bacakan arti" />
        </Field>
        <Field label="Auto-lanjut ke pelajaran berikutnya">
          <Switch checked={s.autoNext} onCheckedChange={(v) => s.update({ autoNext: v })} aria-label="Auto-lanjut" />
        </Field>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 text-[13px] font-medium">
      <span>{label}</span>
      {children}
    </div>
  );
}
