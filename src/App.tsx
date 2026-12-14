import { useEffect } from 'react';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { useShortcuts } from '@/hooks/useShortcuts';
import { AppBar } from '@/components/AppBar';
import { Companion } from '@/components/Companion';
import { Dock } from '@/components/Dock';
import { HoverTip } from '@/components/Tooltip';
import { Toast } from '@/components/Toast';
import { LibrarySheet } from '@/components/LibrarySheet';
import { ImportDialog } from '@/components/ImportDialog';
import { VocabDialog } from '@/components/VocabDialog';
import { ReadView } from '@/components/modes/ReadView';
import { ListenView } from '@/components/modes/ListenView';
import { WriteView } from '@/components/modes/WriteView';

export function App() {
  const lesson = useApp((s) => s.lesson);
  const mode = useSettings((s) => s.mode);

  useEffect(() => {
    void (async () => {
      const app = useApp.getState();
      await Promise.all([app.loadLibrary(), app.loadVocab(), app.loadMarks()]);
      const last = useSettings.getState().last;
      await app.openLesson(useApp.getState().lessons.some((l) => l.id === last) ? last : 'B0');
    })();
  }, []);

  useShortcuts();

  return (
    <div className="min-h-dvh bg-ground text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-white"
      >
        Lompat ke transkrip
      </a>
      <AppBar />
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-8 px-4 lg:grid-cols-[minmax(0,65fr)_minmax(340px,35fr)] lg:px-6">
        <main id="main" className="min-w-0 pt-6 pb-[calc(var(--dock-h)+40px)]">
          {!lesson ? (
            <p className="py-20 text-center text-[13px] text-ink-2">Memuat pelajaran…</p>
          ) : mode === 'dengar' ? (
            <ListenView key={lesson.id} lesson={lesson} />
          ) : mode === 'tulis' ? (
            <WriteView key={lesson.id} lesson={lesson} />
          ) : (
            <ReadView key={lesson.id} lesson={lesson} />
          )}
        </main>
        <Companion />
      </div>
      <Dock />
      <HoverTip />
      <Toast />
      <LibrarySheet />
      <ImportDialog />
      <VocabDialog />
    </div>
  );
}
