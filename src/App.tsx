import { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { useShortcuts } from '@/hooks/useShortcuts';
import { Topbar, type Panel } from '@/components/Topbar';
import { Hero } from '@/components/Hero';
import { Transcript } from '@/components/Transcript';
import { Tooltip } from '@/components/Tooltip';
import { WordPanel } from '@/components/WordPanel';
import { Player } from '@/components/Player';
import { Dock } from '@/components/Dock';
import { Toast } from '@/components/Toast';
import { LibraryPanel } from '@/components/LibraryPanel';
import { ImportPanel } from '@/components/ImportPanel';
import { VocabPanel } from '@/components/VocabPanel';

export function App() {
  const lesson = useApp((s) => s.lesson);
  const showPy = useSettings((s) => s.showPy);
  const [panel, setPanel] = useState<Panel>(null);

  useEffect(() => {
    void (async () => {
      const app = useApp.getState();
      await Promise.all([app.loadLibrary(), app.loadVocab()]);
      const last = useSettings.getState().last;
      await app.openLesson(useApp.getState().lessons.some((l) => l.id === last) ? last : 'B0');
    })();
  }, []);

  const closePanel = useCallback(() => setPanel(null), []);
  useShortcuts(closePanel);

  return (
    <div className={showPy ? 'app' : 'app nopy'}>
      <Topbar onOpen={setPanel} />
      <main className="container">
        {lesson ? (
          <>
            <Hero lesson={lesson} />
            <Transcript key={lesson.id} lesson={lesson} />
          </>
        ) : (
          <p className="desc">Memuat…</p>
        )}
      </main>

      <Tooltip />
      <WordPanel />
      <Player />
      <Dock />
      <Toast />
      <LibraryPanel open={panel === 'library'} onClose={closePanel} />
      <ImportPanel open={panel === 'import'} onClose={closePanel} />
      <VocabPanel open={panel === 'vocab'} onClose={closePanel} />
    </div>
  );
}
