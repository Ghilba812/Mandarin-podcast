import { useEffect, useRef, useState } from 'react';
import type { Word } from '@/lib/types';
import { MASTERY, masteryOf } from '@/lib/mastery';
import { getApp } from '@/store/app';

/** Pinyin + arti saat kursor di atas kata (hanya perangkat dengan mouse). */
export function HoverTip() {
  const [word, setWord] = useState<Word | null>(null);
  const el = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const find = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('ruby.w[data-l]') : null);
    const place = () => {
      const t = el.current;
      if (!t) return;
      const { x, y } = pos.current;
      const w = t.offsetWidth || 220;
      const h = t.offsetHeight || 64;
      t.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, x + 14))}px`;
      t.style.top = `${y + 20 + h > innerHeight - 72 ? y - h - 14 : y + 20}px`;
    };
    const over = (e: MouseEvent) => {
      const r = find(e.target);
      if (!r) return;
      pos.current = { x: e.clientX, y: e.clientY };
      setWord(getApp().lesson?.lines[Number(r.dataset.l)]?.w[Number(r.dataset.k)] ?? null);
      requestAnimationFrame(place);
    };
    const out = (e: MouseEvent) => {
      if (find(e.target) && !find(e.relatedTarget)) setWord(null);
    };
    const move = (e: MouseEvent) => {
      pos.current = { x: e.clientX, y: e.clientY };
      place();
    };
    const hide = () => setWord(null);
    document.addEventListener('mouseover', over);
    document.addEventListener('mouseout', out);
    document.addEventListener('mousemove', move, { passive: true });
    document.addEventListener('mousedown', hide);
    addEventListener('scroll', hide, { passive: true, capture: true });
    return () => {
      document.removeEventListener('mouseover', over);
      document.removeEventListener('mouseout', out);
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mousedown', hide);
      removeEventListener('scroll', hide, { capture: true });
    };
  }, []);

  if (!word) return null;
  const m = masteryOf(getApp().marks, word[0]);
  return (
    <div className="hover-tip" ref={el} role="tooltip">
      <div className="flex items-baseline gap-2">
        <span className="font-zh text-lg leading-tight">{word[0]}</span>
        <span className="text-[13px] font-semibold text-[var(--inverse-accent)]">{word[1]}</span>
      </div>
      <div className="text-[13px] leading-snug text-inverse-ink">{word[2] || '—'}</div>
      <div className="mt-1 text-[11px] text-inverse-ink-2">{MASTERY.find((x) => x.id === m)?.label} · klik untuk detail</div>
    </div>
  );
}
