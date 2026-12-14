import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { Lesson } from '@/lib/types';
import { blockOf, buildBlocks, type Block } from '@/lib/lesson/blocks';
import { formatClock } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Words } from './Words';
import { WritePanel } from './WritePanel';

/** Transkrip sebagai kartu per kalimat (atau per paragraf). Dipasang ulang tiap pelajaran berganti. */
export function Transcript({ lesson }: { lesson: Lesson }) {
  const index = useApp((s) => s.index);
  const checked = useApp((s) => s.checked);
  const scores = useApp((s) => s.progress.sc);
  const vocab = useApp((s) => s.vocab);
  const picked = useApp((s) => s.picked);
  const { mode, showTr, autoScroll } = useSettings();
  const paragraph = useSettings((s) => s.paragraph) && mode !== 'tulis';
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const activeRef = useRef<HTMLElement>(null);

  const blocks = useMemo(() => buildBlocks(lesson.lines, paragraph), [lesson, paragraph]);
  const saved = useMemo(() => new Set(vocab.map((v) => v.hz)), [vocab]);
  const active = blockOf(blocks, index);

  // Gulir hanya bila kalimat aktif tidak terlihat di antara toolbar dan dock.
  useEffect(() => {
    const card = activeRef.current;
    if (!autoScroll || !card) return;
    const el = card.querySelector<HTMLElement>('.sent.on') ?? card;
    const r = el.getBoundingClientRect();
    const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0;
    const bottom = document.querySelector('.dock')?.getBoundingClientRect().top ?? innerHeight;
    if (r.top < top + 8 || r.bottom > bottom - 8) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [index, paragraph, autoScroll]);

  const toggle = (from: number) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(from)) n.delete(from);
      else n.add(from);
      return n;
    });

  return (
    <section className="cards" aria-label="Transkrip">
      {blocks.map((b, k) => {
        const on = k === active;
        const sc = scores[b.from];
        const tulis = mode === 'tulis';
        return (
          <Card
            key={b.from}
            ref={on ? activeRef : undefined}
            lesson={lesson}
            block={b}
            n={k}
            on={on}
            cur={on ? index : -1}
            paragraph={paragraph}
            hidden={tulis && sc == null && (b.from > index || (on && !checked))}
            writing={tulis && on}
            score={tulis ? sc : undefined}
            showTr={showTr || open.has(b.from)}
            onToggleTr={toggle}
            saved={saved}
            pickKey={picked && picked.line >= b.from && picked.line < b.to ? `${picked.line}:${picked.word[0]}` : ''}
          />
        );
      })}
    </section>
  );
}

interface CardProps {
  ref?: React.Ref<HTMLElement>;
  lesson: Lesson;
  block: Block;
  n: number;
  on: boolean;
  /** Kalimat aktif (hanya bila kartu ini aktif), untuk sorotan di dalam paragraf. */
  cur: number;
  paragraph: boolean;
  /** Mode Tulis: teks disembunyikan sampai dicek. */
  hidden: boolean;
  writing: boolean;
  score: number | undefined;
  showTr: boolean;
  onToggleTr: (from: number) => void;
  saved: Set<string>;
  /** Kata terpilih di kartu ini, "kalimat:hanzi" ('' bila tidak ada). */
  pickKey: string;
}

const Card = memo(function Card(p: CardProps) {
  const { lesson, block: b } = p;
  const lines = lesson.lines.slice(b.from, b.to);
  const warn = lines.some((l) => l.bad || l.back);
  const cut = p.pickKey.indexOf(':');
  const pickLine = cut < 0 ? -1 : Number(p.pickKey.slice(0, cut));
  const pickHz = p.pickKey.slice(cut + 1);
  const play = () => {
    if (p.score != null || p.writing) useApp.getState().clearScore(b.from);
    engine.playLine(b.from);
  };

  return (
    <article ref={p.ref} className={p.on ? 'card on' : 'card'}>
      <header className="card-h">
        <span className="num">#{p.n + 1}</span>
        <button className="ts" onClick={play} title="Putar dari kalimat ini">
          ▶ {b.s != null ? formatClock(b.s) : 'Putar'}
        </button>
        {p.score != null && <span className={p.score < 80 ? 'sc lo' : 'sc'}>{p.score}%</span>}
        {warn && (
          <span
            className="warn"
            title="Pecahan kata tidak cocok dengan kalimat (arti per kata tidak ditampilkan) atau timestamp mundur."
          >
            !
          </span>
        )}
        <span className="sp" />
        {!p.hidden && (
          <>
            <button className="btn sm" onClick={() => engine.speak(b.zh)} title="Dengarkan dengan suara mesin">
              🔊 Dengar
            </button>
            <button className="btn sm" aria-pressed={p.showTr} onClick={() => p.onToggleTr(b.from)}>
              Arti
            </button>
          </>
        )}
      </header>
      {p.hidden ? (
        !p.writing && <div className="zh mute">· · ·</div>
      ) : (
        <div className="zh">
          {lines.map((l, j) => {
            const at = b.from + j;
            return (
              <span key={at} className={p.paragraph && at === p.cur ? 'sent on' : 'sent'}>
                <Words line={l} at={at} saved={p.saved} picked={pickLine === at ? l.w.findIndex((w) => w[0] === pickHz) : -1} />
              </span>
            );
          })}
        </div>
      )}
      {p.writing && <WritePanel />}
      {!p.hidden && p.showTr && <div className="tr">{b.tr || '(Terjemahan belum ada.)'}</div>}
      {!p.hidden && !p.paragraph && lines[0].note && <div className="note">{lines[0].note}</div>}
    </article>
  );
});
