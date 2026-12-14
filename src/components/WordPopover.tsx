import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { say } from '@/lib/tts';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';

export function WordPopover() {
  const pop = useApp((s) => s.popover);
  const close = () => useApp.getState().showPopover(null);
  const el = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!pop || !el.current) return;
    const { offsetWidth: w, offsetHeight: h } = el.current;
    const r = pop.rect;
    const left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    const top = r.bottom + h + 16 > innerHeight ? r.top - h - 8 : r.bottom + 8;
    setPos({ left, top });
  }, [pop]);

  useEffect(() => {
    if (!pop) return;
    const onDown = (e: MouseEvent) => {
      if (!el.current?.contains(e.target as Node)) close();
    };
    const onScroll = () => close();
    document.addEventListener('mousedown', onDown);
    addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('mousedown', onDown);
      removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [pop]);

  if (!pop) return null;
  const [hz, py, meaning] = pop.word;
  return (
    <div className="pop" ref={el} style={pos} role="dialog" aria-label={`Arti ${hz}`}>
      <div className="h">{hz}</div>
      <div className="p">{py}</div>
      <div>{meaning}</div>
      <button
        onClick={() => {
          engine.pauseAll();
          void say(hz, 'zh-CN', 0.7);
        }}
      >
        Dengar kata
      </button>
    </div>
  );
}
