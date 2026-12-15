import { useApp } from '@/store/app';
import { track, useActivity } from '@/store/activity';

/**
 * Pencatat riwayat: detik memutar (tiap 5 dtk saat tab terlihat dan sedang memutar)
 * dan kalimat yang berganti saat memutar. Dikte dan kartu dicatat di store app.
 */
export function initActivity() {
  void useActivity.getState().load();
  setInterval(() => {
    if (useApp.getState().playing && document.visibilityState === 'visible') track({ sec: 5 });
  }, 5000);
  let prev = { id: '', index: -1 };
  useApp.subscribe((s) => {
    const id = s.lesson?.id ?? '';
    if (id === prev.id && s.index !== prev.index && s.playing) track({ lines: 1 });
    prev = { id, index: s.index };
  });
}
