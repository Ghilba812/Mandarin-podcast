import { lazy, Suspense, useEffect, useState } from 'react';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { useShortcuts } from '@/hooks/useShortcuts';
import { useTheme } from '@/hooks/useTheme';
import { useKeyboard } from '@/hooks/useKeyboard';
import { AppBar } from '@/components/AppBar';
import { Companion } from '@/components/Companion';
import { Dock } from '@/components/Dock';
import { HoverTip } from '@/components/Tooltip';
import { Toast } from '@/components/Toast';

import { ReadView } from '@/components/modes/ReadView';

// Panel yang jarang dibuka dimuat saat pertama kali dibutuhkan.
const LibrarySheet = lazy(() => import('@/components/LibrarySheet').then((m) => ({ default: m.LibrarySheet })));
const ImportDialog = lazy(() => import('@/components/ImportDialog').then((m) => ({ default: m.ImportDialog })));
const VocabDialog = lazy(() => import('@/components/VocabDialog').then((m) => ({ default: m.VocabDialog })));
const ListenView = lazy(() => import('@/components/modes/ListenView').then((m) => ({ default: m.ListenView })));
const WriteView = lazy(() => import('@/components/modes/WriteView').then((m) => ({ default: m.WriteView })));
const LineEditor = lazy(() => import('@/components/LineEditor').then((m) => ({ default: m.LineEditor })));
const TimingEditor = lazy(() => import('@/components/TimingEditor').then((m) => ({ default: m.TimingEditor })));

export function App() {
  const lesson = useApp((s) => s.lesson);
  const mode = useSettings((s) => s.mode);
  const panel = useApp((s) => s.panel);
  /** Panel yang pernah dibuka tetap terpasang agar animasi tutupnya jalan. */
  const [seen, setSeen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void (async () => {
      const app = useApp.getState();
      await Promise.all([app.loadLibrary(), app.loadVocab(), app.loadMarks()]);
      const last = useSettings.getState().last;
      await app.openLesson(useApp.getState().lessons.some((l) => l.id === last) ? last : 'B0');
    })();
  }, []);

  useShortcuts();
  useTheme();
  useKeyboard();
  // Penyesuaian state saat render (pola resmi React), bukan efek.
  if (panel && !seen[panel]) setSeen({ ...seen, [panel]: true });

  return (
    <div className="min-h-dvh bg-ground text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-inverse focus:px-3 focus:py-2 focus:text-inverse-ink"
      >
        Lompat ke transkrip
      </a>
      <AppBar />
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-8 px-4 lg:grid-cols-[minmax(0,65fr)_minmax(340px,35fr)] lg:px-6">
        <main id="main" className="min-w-0 pt-6 pb-[calc(var(--dock-h)+40px)]">
          {!lesson ? (
            <p className="py-20 text-center text-[13px] text-ink-2">Memuat pelajaran…</p>
          ) : mode === 'dengar' ? (
            <div key={`d${lesson.id}`} className="mode-enter"><Suspense fallback={null}><ListenView lesson={lesson} /></Suspense></div>
          ) : mode === 'tulis' ? (
            <div key={`t${lesson.id}`} className="mode-enter"><Suspense fallback={null}><WriteView lesson={lesson} /></Suspense></div>
          ) : (
            <div key={`b${lesson.id}`} className="mode-enter"><ReadView lesson={lesson} /></div>
          )}
        </main>
        <Companion />
      </div>
      <Dock />
      <HoverTip />
      <Toast />
      <Suspense fallback={null}>
        {(panel === 'library' || seen.library) && <LibrarySheet />}
        {(panel === 'import' || seen.import) && <ImportDialog />}
        {(panel === 'vocab' || seen.vocab) && <VocabDialog />}
        {panel === 'timing' && <TimingEditor />}
        {panel === 'edit' && <LineEditor />}
      </Suspense>
    </div>
  );
}
