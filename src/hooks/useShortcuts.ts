import { useEffect } from 'react';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';

/** Spasi = putar/jeda · ← → = pindah kalimat · R = ulang · Esc = tutup panel. */
export function useShortcuts(onEscape: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEscape();
        useApp.getState().showPopover(null);
        return;
      }
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ') {
        e.preventDefault();
        engine.toggle();
      } else if (e.key === 'ArrowRight') engine.next();
      else if (e.key === 'ArrowLeft') engine.prev();
      else if (e.key === 'r' || e.key === 'R') engine.replay();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onEscape]);
}
