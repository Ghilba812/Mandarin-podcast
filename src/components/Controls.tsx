import type { Mode } from '@/lib/types';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';

const MODES: { id: Mode; label: string }[] = [
  { id: 'dengar', label: 'Dengar' },
  { id: 'baca', label: 'Baca' },
  { id: 'tulis', label: 'Tulis' },
];

export function Controls() {
  const playing = useApp((s) => s.playing);
  const mode = useSettings((s) => s.mode);
  const update = useSettings((s) => s.update);

  return (
    <div className="ctl">
      <button className="b" onClick={() => engine.prev()} title="Kalimat sebelumnya (←)" aria-label="Kalimat sebelumnya">
        ◀
      </button>
      <button className="b play" onClick={() => engine.toggle()}>
        {playing ? 'Jeda' : 'Putar'}
      </button>
      <button className="b" onClick={() => engine.next()} title="Kalimat berikutnya (→)" aria-label="Kalimat berikutnya">
        ▶
      </button>
      <button className="b" onClick={() => engine.replay()} title="Ulang kalimat (R)" aria-label="Ulang kalimat">
        ↺
      </button>
      <div className="tabs" role="group" aria-label="Mode">
        {MODES.map((m) => (
          <button
            key={m.id}
            aria-pressed={mode === m.id}
            onClick={() => {
              if (mode !== m.id) engine.pauseAll();
              update({ mode: m.id });
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
