import { useEffect } from 'react';

/**
 * Deteksi keyboard virtual (HP) lewat visualViewport. Saat terbuka:
 * <html data-kb="true"> dan --kb-h = tinggi keyboard. Dock disembunyikan lewat CSS
 * supaya input dan hasil dikte tidak tertutup.
 */
export function useKeyboard() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    const update = () => {
      const h = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      const open = h > 120 && !!document.activeElement?.matches('input, textarea');
      root.dataset.kb = String(open);
      root.style.setProperty('--kb-h', `${open ? h : 0}px`);
    };
    vv.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', () => setTimeout(update, 50));
    return () => {
      vv.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
    };
  }, []);
}
