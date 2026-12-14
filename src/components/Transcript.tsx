import { useEffect, useRef } from 'react';
import { formatTime } from '@/lib/text';
import { isTimed } from '@/lib/lesson/parse';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Words } from './Words';

/** Daftar semua kalimat. Klik kalimat = lompat ke sana dan putar. */
export function Transcript() {
  const lesson = useApp((s) => s.lesson);
  const index = useApp((s) => s.index);
  const scores = useApp((s) => s.progress.sc);
  const mode = useSettings((s) => s.mode);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const b = box.current;
    const r = b?.querySelector<HTMLElement>('.row.cur');
    if (!b || !r) return;
    if (r.offsetTop < b.scrollTop || r.offsetTop > b.scrollTop + b.clientHeight - 80)
      b.scrollTop = r.offsetTop - b.clientHeight / 3;
  }, [index, lesson?.id]);

  if (!lesson) return <div className="list" />;
  const timed = isTimed(lesson);

  return (
    <div className="list" ref={box}>
      {lesson.lines.map((l, i) => {
        const sc = scores[i];
        const hidden = mode === 'tulis' && i >= index && sc == null;
        return (
          <div
            key={i}
            className={['row', i === index ? 'cur' : '', l.bad || l.back ? 'bad' : ''].join(' ')}
            onClick={() => {
              if (mode === 'tulis') useApp.getState().clearScore(i);
              engine.playLine(i);
            }}
          >
            <div className="t">
              {timed ? formatTime(l.s) : i + 1}
              {sc != null && <div className={sc < 80 ? 'sc lo' : 'sc'}>{sc}%</div>}
            </div>
            <div>
              {hidden ? (
                <div className="z hidden">· · ·</div>
              ) : (
                <>
                  <div className="z">
                    <Words line={l} />
                  </div>
                  <div className="r tr">{l.tr}</div>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
