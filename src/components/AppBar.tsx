import { BookMarked, Library, Moon, PanelRight, Plus, Sun, Type } from 'lucide-react';
import type { Mode } from '@/lib/types';
import { PINYIN_MODES, type PinyinMode } from '@/lib/mastery';
import { completion, pct } from '@/lib/stats';
import { dueCount } from '@/lib/vocab';
import { today } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings, type Theme } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Segmented } from './Segmented';

export const MODES: { value: Mode; label: string }[] = [
  { value: 'dengar', label: 'Dengar' },
  { value: 'baca', label: 'Baca' },
  { value: 'tulis', label: 'Tulis' },
];

export function setMode(m: Mode) {
  if (useSettings.getState().mode !== m) engine.pauseAll();
  useSettings.getState().update({ mode: m });
}

/** App bar 52 px: Pustaka + judul + progres · mode · pinyin, Kosakata, Impor. */
export function AppBar() {
  const lesson = useApp((s) => s.lesson);
  const progress = useApp((s) => s.progress);
  const due = useApp((s) => dueCount(s.vocab, today()));
  const drawer = useApp((s) => s.drawer);
  const { mode, pinyin, update } = useSettings();
  const done = lesson ? completion(progress, lesson.lines.length) : 0;
  const open = useApp.getState().openPanel;

  return (
    <header className="sticky top-0 z-10 border-b border-hairline bg-ground/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
      <div className="mx-auto grid h-[52px] max-w-[1600px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => open('library')} className="h-10 px-2.5" aria-label="Buka Pustaka">
            <Library />
            <span className="hidden sm:inline">Pustaka</span>
          </Button>
          <span className="hidden h-5 w-px bg-hairline sm:block" aria-hidden />
          <h1 className="min-w-0 truncate text-[14px] font-semibold" title={lesson?.title}>
            {lesson?.title ?? 'Memuat…'}
          </h1>
          {lesson && (
            <span
              className="num hidden shrink-0 rounded-full bg-subtle sm:inline px-2 py-0.5 text-[11.5px] text-ink-2"
              title={`Posisi kalimat ${progress.i + 1} dari ${lesson.lines.length}`}
            >
              {pct(done)}
            </span>
          )}
        </div>

        <Segmented label="Mode belajar" value={mode} onChange={setMode} options={MODES} className="hidden md:inline-flex" />

        <div className="flex items-center justify-end gap-1.5">
          <div className="hidden items-center gap-2 xl:flex">
            <span className="text-xs font-semibold text-ink-2">Pinyin</span>
            <Segmented
              label="Pinyin"
              size="sm"
              value={pinyin}
              onChange={(v: PinyinMode) => update({ pinyin: v })}
              options={PINYIN_MODES.map((p) => ({ value: p.id, label: p.label }))}
            />
          </div>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Pengaturan pinyin">
                <Type />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-3">
              <div className="mb-2 text-xs font-semibold text-ink-2">Pinyin</div>
              <Segmented
                label="Pinyin"
                size="sm"
                value={pinyin}
                onChange={(v: PinyinMode) => update({ pinyin: v })}
                options={PINYIN_MODES.map((p) => ({ value: p.id, label: p.label }))}
              />
            </PopoverContent>
          </Popover>
          <ThemeButton />
          <Button variant="outline" size="sm" className="h-10" onClick={() => open('vocab')} aria-label={`Kosakata, ${due} jatuh tempo hari ini`}>
            <BookMarked />
            <span className="hidden sm:inline">Kosakata</span>
            <span
              className={
                'num min-w-5 rounded-full px-1.5 text-[11px] leading-5 ' + (due ? 'bg-vermilion text-white' : 'bg-subtle text-ink-2')
              }
            >
              {due}
            </span>
          </Button>
          <Button size="sm" className="h-10" onClick={() => open('import', 'json')}>
            <Plus />
            <span className="hidden sm:inline">Impor</span>
            <span className="sr-only sm:hidden">Impor</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Media dan Inspektur Kata"
            aria-pressed={drawer}
            onClick={() => useApp.getState().setDrawer(!drawer)}
          >
            <PanelRight />
          </Button>
        </div>
      </div>
      <div className="border-t border-hairline px-3 py-1.5 md:hidden">
        <Segmented label="Mode belajar" value={mode} onChange={setMode} options={MODES} className="flex w-full [&>*]:flex-1" />
      </div>
    </header>
  );
}

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
  { value: 'system', label: 'Sistem' },
];

/** Pilihan tema: Terang, Gelap (Warm Ink Night), atau ikut sistem. */
function ThemeButton() {
  const theme = useSettings((s) => s.theme);
  const update = useSettings((s) => s.update);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Tema tampilan">
          <Sun className="dark:hidden" />
          <Moon className="hidden dark:block" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-3">
        <div className="mb-2 text-xs font-semibold text-ink-2">Tema</div>
        <Segmented label="Tema" size="sm" value={theme} onChange={(v: Theme) => update({ theme: v })} options={THEMES} />
      </PopoverContent>
    </Popover>
  );
}
