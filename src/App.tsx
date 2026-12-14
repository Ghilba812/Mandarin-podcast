import { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { useShortcuts } from '@/hooks/useShortcuts';
import { LessonHeader } from '@/components/LessonHeader';
import { Stage } from '@/components/Stage';
import { Caption } from '@/components/Caption';
import { Controls } from '@/components/Controls';
import { WritePanel } from '@/components/WritePanel';
import { SettingsPanel } from '@/components/SettingsPanel';
import { Transcript } from '@/components/Transcript';
import { WordPopover } from '@/components/WordPopover';
import { LibraryPanel } from '@/components/LibraryPanel';
import { ImportPanel } from '@/components/ImportPanel';

type Panel = 'library' | 'import' | null;

export function App() {
  const lesson = useApp((s) => s.lesson);
  const { showPy, showTr, mode } = useSettings();
  const [panel, setPanel] = useState<Panel>(null);

  useEffect(() => {
    void (async () => {
      const app = useApp.getState();
      await app.loadLibrary();
      const last = useSettings.getState().last;
      await app.openLesson(useApp.getState().lessons.some((l) => l.id === last) ? last : 'B0');
    })();
  }, []);

  const closePanel = useCallback(() => setPanel(null), []);
  useShortcuts(closePanel);

  return (
    <div className={[showPy ? '' : 'nopy', showTr ? '' : 'notr'].join(' ')}>
      <header className="top pad">
        <div className="brand">
          Teh Sore<span>听 · 读 · 写</span>
        </div>
        <button className="tb" onClick={() => setPanel('library')}>
          Pustaka
        </button>
        <button className="tb pri" onClick={() => setPanel('import')}>
          + Impor
        </button>
      </header>

      <main className="grid pad">
        <section>
          {lesson ? (
            <>
              <LessonHeader lesson={lesson} />
              <Stage key={lesson.id} lesson={lesson} />
              <Caption />
              <Controls />
              {mode === 'tulis' && <WritePanel />}
              <SettingsPanel />
            </>
          ) : (
            <h1>Memuat…</h1>
          )}
        </section>
        <section>
          <Transcript />
        </section>
      </main>

      <WordPopover />
      <LibraryPanel open={panel === 'library'} onClose={() => setPanel(null)} />
      <ImportPanel open={panel === 'import'} onClose={() => setPanel(null)} />
    </div>
  );
}
