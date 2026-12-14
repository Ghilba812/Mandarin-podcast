import { useEffect } from 'react';
import { engine } from '@/player/engine';
import { MASTERY } from '@/lib/mastery';
import { blockOf, buildBlocks, hasGroups } from '@/lib/lesson/blocks';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';

/**
 * Spasi putar/jeda · ←/→ kalimat · R ulang · T arti kalimat aktif ·
 * 1/2/3 status kata terpilih · S simpan kata · Esc tutup.
 * Nonaktif saat mengetik dan saat dialog terbuka (kecuali Esc).
 */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const app = useApp.getState();
      if (e.key === 'Escape') {
        // Dialog/sheet/popover Radix menutup sendiri; jangan ikut melepas kata terpilih.
        if (app.panel || document.querySelector('[role="dialog"], [role="alertdialog"], [data-radix-popper-content-wrapper]')) return;
        if (app.drawer) return app.setDrawer(false);
        app.pick(null);
        return;
      }
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, select, [contenteditable="true"]') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (app.panel || document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const k = e.key.toLowerCase();
      if (e.key === ' ') {
        if (el.closest('button, [role="button"], [role="radio"], [role="tab"]')) return;
        e.preventDefault();
        engine.toggle();
      } else if (e.key === 'ArrowRight') {
        if (el.closest('[role="slider"], [role="radiogroup"], [role="group"]')) return;
        e.preventDefault();
        engine.next();
      } else if (e.key === 'ArrowLeft') {
        if (el.closest('[role="slider"], [role="radiogroup"], [role="group"]')) return;
        e.preventDefault();
        engine.prev();
      } else if (k === 'r') engine.replay();
      else if (k === 't') toggleActiveTr();
      else if (k === 's' && app.picked) void app.toggleVocab(app.picked.word, app.picked.line);
      else if (app.picked) {
        const m = MASTERY.find((x) => x.key === e.key);
        if (m) void app.setMastery(app.picked.word[0], m.id);
      }
    };
    // Fase capture di window: berjalan sebelum Radix menutup lapisan.
    addEventListener('keydown', onKey, true);
    return () => removeEventListener('keydown', onKey, true);
  }, []);
}

/** T: buka/tutup arti blok aktif (Baca) atau arti di panggung Dengar. */
function toggleActiveTr() {
  const app = useApp.getState();
  const s = useSettings.getState();
  if (!app.lesson) return;
  if (s.mode === 'dengar') return s.update({ listenTr: !s.listenTr });
  const blocks = buildBlocks(app.lesson.lines, s.paragraph && hasGroups(app.lesson.lines));
  const b = blocks[blockOf(blocks, app.index)];
  if (b) app.toggleTr(b.from);
}
