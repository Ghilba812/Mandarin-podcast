import { useEffect, useRef, useState } from 'react';
import type { Word } from '@/lib/types';
import { getApp } from '@/store/app';

/** Arti kata saat kursor di atas kata (hanya perangkat dengan mouse). */
export function Tooltip() {
  const [word, setWord] = useState<Word | null>(null);
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const find = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('ruby.w[data-l]') : null);
    const over = (e: MouseEvent) => {
      const r = find(e.target);
      if (!r) return;
      const w = getApp().lesson?.lines[Number(r.dataset.l)]?.w[Number(r.dataset.k)];
      setWord(w ?? null);
      move(e);
    };
    const out = (e: MouseEvent) => {
      if (find(e.target) && !find(e.relatedTarget)) setWord(null);
    };
    const move = (e: MouseEvent) => {
      const t = el.current;
      if (!t) return;
      const w = t.offsetWidth || 260;
      const h = t.offsetHeight || 70;
      t.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, e.clientX + 14))}px`;
      t.style.top = `${e.clientY + 18 + h > innerHeight - 8 ? e.clientY - h - 12 : e.clientY + 18}px`;
    };
    const hide = () => setWord(null);
    document.addEventListener('mouseover', over);
    document.addEventListener('mouseout', out);
    document.addEventListener('mousemove', move, { passive: true });
    addEventListener('scroll', hide, { passive: true, capture: true });
    return () => {
      document.removeEventListener('mouseover', over);
      document.removeEventListener('mouseout', out);
      document.removeEventListener('mousemove', move);
      removeEventListener('scroll', hide, { capture: true });
    };
  }, []);

  return (
    <div className="tip" ref={el} hidden={!word} role="tooltip">
      {word && (
        <>
          <div>
            <span className="tip-hz">{word[0]}</span> <span className="tip-py">{word[1]}</span>
          </div>
          <div className="tip-tr">{word[2] || '—'}</div>
        </>
      )}
    </div>
  );
}
