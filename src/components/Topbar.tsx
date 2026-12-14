import { hasGroups } from '@/lib/lesson/blocks';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';

export type Panel = 'library' | 'import' | 'vocab' | null;

/** Toolbar atas: tampilan transkrip + panel. */
export function Topbar({ onOpen }: { onOpen: (p: Panel) => void }) {
  const lesson = useApp((s) => s.lesson);
  const nVocab = useApp((s) => s.vocab.length);
  const { showPy, paragraph, showTr, mode, update } = useSettings();
  const grouped = !!lesson && hasGroups(lesson.lines);
  const paraOff = !grouped || mode === 'tulis';

  return (
    <header className="topbar">
      <div className="topbar-in">
        <div className="brand">
          <div className="logo" aria-hidden>
            茶
          </div>
          <div>
            <div className="brand-t">Teh Sore</div>
            <div className="brand-s">{lesson?.title ?? 'Memuat…'}</div>
          </div>
        </div>
        <nav className="toolbar" aria-label="Tampilan">
          <button className="btn" aria-pressed={showPy} onClick={() => update({ showPy: !showPy })}>
            Pinyin: {showPy ? 'ON' : 'OFF'}
          </button>
          <button
            className="btn"
            aria-pressed={paragraph && !paraOff}
            disabled={paraOff}
            onClick={() => update({ paragraph: !paragraph })}
            title={
              mode === 'tulis'
                ? 'Mode Tulis selalu per kalimat'
                : grouped
                  ? 'Ganti tampilan per kalimat / per paragraf'
                  : 'Pelajaran ini belum punya field group'
            }
          >
            {paragraph && !paraOff ? '📄 Per paragraf' : '✂ Per kalimat'}
          </button>
          <button className="btn" aria-pressed={showTr} onClick={() => update({ showTr: !showTr })}>
            Semua arti
          </button>
          <button className="btn" onClick={() => onOpen('vocab')}>
            📚 Kosakata ({nVocab})
          </button>
          <button className="btn" onClick={() => onOpen('library')}>
            Pustaka
          </button>
          <button className="btn amber" onClick={() => onOpen('import')}>
            + Impor
          </button>
        </nav>
      </div>
    </header>
  );
}
