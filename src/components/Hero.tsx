import type { Lesson, Mode } from '@/lib/types';
import { hasTimes } from '@/lib/lesson/parse';
import { engine } from '@/player/engine';
import { useSettings } from '@/store/settings';
import { SettingsPanel } from './SettingsPanel';

const TYPE_LABEL = { youtube: 'YouTube', file: 'File audio/video', tts: 'Suara mesin' } as const;
const MODES: { id: Mode; label: string }[] = [
  { id: 'dengar', label: 'Dengar' },
  { id: 'baca', label: 'Baca' },
  { id: 'tulis', label: 'Tulis' },
];

/** Kartu judul pelajaran: info, mode, pengaturan. */
export function Hero({ lesson }: { lesson: Lesson }) {
  const mode = useSettings((s) => s.mode);
  const update = useSettings((s) => s.update);
  const bad = lesson.lines.filter((l) => l.bad).length;
  const badge = [TYPE_LABEL[lesson.source.type], lesson.level, `${lesson.lines.length} kalimat`].filter(Boolean).join(' · ');

  return (
    <section className="hero">
      <span className="badge">{badge}</span>
      <h1>{lesson.title}</h1>
      {lesson.summary && <p className="desc">{lesson.summary}</p>}
      <p className="desc">
        Arahkan kursor ke kata untuk melihat arti, klik kata untuk melafalkan atau menyimpannya, dan tekan{' '}
        <b>▶ MM:SS</b> untuk memutar dari kalimat itu.
        {bad ? ` ${bad} kalimat bertanda ! tidak menampilkan arti per kata.` : ''}
        {lesson.source.type !== 'tts' && !hasTimes(lesson.lines) && ' Tanpa timestamp: teks tidak ikut bergerak dengan media.'}
      </p>
      <div className="hero-row">
        <div className="seg light" role="group" aria-label="Mode">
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
      <SettingsPanel />
    </section>
  );
}
