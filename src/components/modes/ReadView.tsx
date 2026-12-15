import { memo, useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, Languages, Play, Settings2, Volume2, Pencil } from 'lucide-react';
import type { Lesson } from '@/lib/types';
import type { Marks, PinyinMode } from '@/lib/mastery';
import { blockOf, buildBlocks, hasGroups, type Block } from '@/lib/lesson/blocks';
import { hasTimes } from '@/lib/lesson/parse';
import { formatClock } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Segmented } from '../Segmented';
import { Words } from '../Words';
import { LessonMeta } from './LessonMeta';

/** Mode Baca: transkrip editorial per kalimat / per paragraf. */
export function ReadView({ lesson }: { lesson: Lesson }) {
  const index = useApp((s) => s.index);
  const playing = useApp((s) => s.playing);
  const marks = useApp((s) => s.marks);
  const picked = useApp((s) => s.picked);
  const openTr = useApp((s) => s.openTr);
  const { pinyin, showTr, autoScroll, paragraph: wantPara, update } = useSettings();
  const grouped = hasGroups(lesson.lines);
  const paragraph = wantPara && grouped;
  const activeRef = useRef<HTMLElement>(null);

  const blocks = useMemo(() => buildBlocks(lesson.lines, paragraph), [lesson, paragraph]);
  const active = blockOf(blocks, index);

  // Gulir hanya bila kalimat aktif keluar dari area antara app bar dan dock.
  useEffect(() => {
    const card = activeRef.current;
    if (!autoScroll || !card) return;
    const el = card.querySelector<HTMLElement>('.sent.on') ?? card;
    const r = el.getBoundingClientRect();
    const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    const bottom = document.querySelector('footer')?.getBoundingClientRect().top ?? innerHeight;
    if (r.top < top + 8 || r.bottom > bottom - 8) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [index, paragraph, autoScroll]);

  return (
    <div className="mx-auto max-w-[760px]">
      <LessonMeta lesson={lesson} />

      <div className="sticky top-[52px] z-[5] -mx-2 mb-4 flex items-center gap-1.5 sm:gap-2 bg-ground/95 px-2 py-2 backdrop-blur-sm max-md:top-[98px]">
        <Segmented
          label="Tampilan transkrip"
          size="sm"
          value={paragraph ? 'para' : 'line'}
          onChange={(v) => update({ paragraph: v === 'para' })}
          options={[
            { value: 'line', label: 'Per Kalimat' },
            {
              value: 'para',
              label: 'Per Paragraf',
              disabled: !grouped,
              title: grouped ? undefined : 'Pelajaran ini belum punya field group',
            },
          ]}
        />
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={showTr}
          onClick={() => update({ showTr: !showTr })}
          className="aria-pressed:bg-subtle aria-pressed:text-ink"
        >
          <Languages />
          <span className="max-sm:hidden">Semua Arti</span>
          <span className="sm:hidden">Arti</span>
        </Button>
        <span className="flex-1" />
        <SyncSettings timed={hasTimes(lesson.lines)} />
      </div>

      <div className={cn('flex flex-col gap-1', pinyin === 'off' && 'py-off-list', playing && 'ambient')}>
        {blocks.map((b, k) => (
          <BlockRow
            key={`${b.from}-${paragraph}`}
            ref={k === active ? activeRef : undefined}
            lesson={lesson}
            block={b}
            n={k}
            on={k === active}
            cur={k === active ? index : -1}
            paragraph={paragraph}
            showTr={showTr || openTr.includes(b.from)}
            marks={marks}
            pinyin={pinyin}
            pickKey={picked && picked.line >= b.from && picked.line < b.to ? `${picked.line}:${picked.word[0]}` : ''}
          />
        ))}
      </div>
    </div>
  );
}

function SyncSettings({ timed }: { timed: boolean }) {
  const { offset, pauseEach, update } = useSettings();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size={pauseEach || offset ? 'sm' : 'icon-sm'}
          aria-label={pauseEach ? 'Pengaturan sinkron (berhenti tiap kalimat aktif)' : 'Pengaturan sinkron'}
          className={pauseEach || offset ? 'text-accent-ink' : undefined}
        >
          <Settings2 />
          {pauseEach && <span className="max-sm:hidden">Berhenti tiap kalimat</span>}
          {!pauseEach && !!offset && <span className="num">{offset > 0 ? '+' : ''}{offset.toFixed(1)} s</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-4">
        <div className="text-[13px] font-semibold">Sinkron</div>
        <label className="mt-3 flex items-center justify-between gap-3 text-[13px]">
          Berhenti tiap kalimat
          <Switch checked={pauseEach} onCheckedChange={(v) => update({ pauseEach: v })} />
        </label>
        <div className="mt-3 flex items-center justify-between gap-3 text-[13px]">
          <span>Geser timestamp</span>
          <span className="flex items-center gap-1">
            <Button variant="outline" size="icon-xs" disabled={!timed} onClick={() => update({ offset: Math.round((offset - 0.1) * 10) / 10 })} aria-label="Geser −0,1 detik">
              −
            </Button>
            <span className="num w-12 text-center text-xs">{offset.toFixed(1)} s</span>
            <Button variant="outline" size="icon-xs" disabled={!timed} onClick={() => update({ offset: Math.round((offset + 0.1) * 10) / 10 })} aria-label="Geser +0,1 detik">
              +
            </Button>
          </span>
        </div>
        <p className="mt-3 text-xs text-pretty text-ink-2">Pakai geser timestamp bila teks selalu terlalu cepat atau lambat dibanding suara.</p>
        <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => useApp.getState().openPanel('import', 'sync')}>
          Sinkronkan dari subtitle…
        </Button>
        <Button variant="outline" size="sm" className="mt-2 w-full" onClick={() => useApp.getState().openPanel('timing')}>
          Edit timestamp per kalimat…
        </Button>
      </PopoverContent>
    </Popover>
  );
}

interface RowProps {
  ref?: React.Ref<HTMLElement>;
  lesson: Lesson;
  block: Block;
  n: number;
  on: boolean;
  cur: number;
  paragraph: boolean;
  showTr: boolean;
  marks: Marks;
  pinyin: PinyinMode;
  pickKey: string;
}

const BlockRow = memo(function BlockRow(p: RowProps) {
  const { lesson, block: b } = p;
  const lines = lesson.lines.slice(b.from, b.to);
  const warn = lines.some((l) => l.bad || l.back);
  const cut = p.pickKey.indexOf(':');
  const pickLine = cut < 0 ? -1 : Number(p.pickKey.slice(0, cut));
  const pickHz = p.pickKey.slice(cut + 1);
  const note = !p.paragraph && lines[0].note;

  return (
    <article
      ref={p.ref}
      aria-current={p.on ? 'true' : undefined}
      className={cn(
        'block-row group relative grid grid-cols-[52px_minmax(0,1fr)] gap-x-3 rounded-xl border px-3 py-3 md:grid-cols-[60px_minmax(0,1fr)] md:px-4',
        p.on ? 'border-hairline bg-surface' : 'border-transparent hover:bg-surface/60',
      )}
    >
      <div className="flex flex-col items-start gap-1 pt-[0.7em]">
        <button
          type="button"
          onClick={() => engine.playLine(b.from)}
          className={cn(
            'press num inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-[11.5px] outline-none hover:bg-subtle focus-visible:outline-2 focus-visible:outline-vermilion',
            p.on ? 'text-accent-ink' : 'text-ink-2',
          )}
          aria-label={`Putar kalimat ${b.from + 1}${b.s != null ? ` dari ${formatClock(b.s)}` : ''}`}
        >
          <Play className="size-3 fill-current" aria-hidden />
          {b.s != null ? formatClock(b.s) : String(p.n + 1).padStart(2, '0')}
        </button>
        {warn && (
          <AlertTriangle
            className="ml-1.5 size-3.5 text-ink-2"
            aria-label="Pecahan kata tidak cocok (arti per kata tidak tampil) atau timestamp mundur"
          />
        )}
      </div>

      <div className="min-w-0 [@media(hover:hover)]:pr-20">
        <p className={cn('zh text-[22px] md:text-[24px]', p.pinyin === 'off' && 'py-off')}>
          {lines.map((l, j) => {
            const at = b.from + j;
            return (
              <span key={at} className={p.paragraph && at === p.cur ? 'sent on' : 'sent'}>
                <Words
                  line={l}
                  at={at}
                  marks={p.marks}
                  pinyin={p.pinyin}
                  picked={pickLine === at ? l.w.findIndex((w) => w[0] === pickHz) : -1}
                />
              </span>
            );
          })}
        </p>
        <div className="reveal" data-open={p.showTr} aria-hidden={!p.showTr}>
          <div>
            <p className="mt-1 text-[14.5px] leading-relaxed text-pretty text-ink-2">{b.tr || 'Terjemahan belum ada.'}</p>
            {note && <p className="mt-1.5 text-[13px] text-pretty text-learn-ink">{note}</p>}
          </div>
        </div>
      </div>

      <div
        className={cn(
          'absolute top-2 right-2 hidden gap-0.5 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex',
          p.on && 'opacity-100',
        )}
      >
        <BlockActions block={b} showTr={p.showTr} />
      </div>
      {p.on && (
        <div className="col-start-2 -ml-2 mt-1 flex gap-1 [@media(hover:hover)]:hidden">
          <BlockActions block={b} showTr={p.showTr} labels />
        </div>
      )}
    </article>
  );
});

function BlockActions({ block: b, showTr, labels }: { block: Block; showTr: boolean; labels?: boolean }) {
  const size = labels ? 'sm' : 'icon-sm';
  return (
    <>
      <Button variant="ghost" size={size} onClick={() => engine.speak(b.zh)} aria-label="Dengar dengan suara mesin" title="Dengar">
        <Volume2 />
        {labels && 'Dengar'}
      </Button>
      <Button
        variant="ghost"
        size={size}
        aria-pressed={showTr}
        onClick={() => useApp.getState().toggleTr(b.from)}
        aria-label="Arti kalimat (T)"
        title="Arti (T)"
        className="aria-pressed:text-accent-ink"
      >
        <Languages />
        {labels && 'Arti'}
      </Button>
      {!useApp.getState().lesson?.builtin && (
        <Button variant="ghost" size={size} onClick={() => useApp.getState().openEdit(b.from)} aria-label="Edit kalimat" title="Edit kalimat">
          <Pencil />
          {labels && 'Edit'}
        </Button>
      )}
    </>
  );
}
