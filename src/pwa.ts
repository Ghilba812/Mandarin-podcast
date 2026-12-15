import { useApp } from '@/store/app';

/**
 * Daftarkan service worker (hanya build produksi, bukan file://). Versi baru → toast
 * "Muat ulang"; tidak pernah memuat ulang tanpa persetujuan pengguna.
 */
export function registerSW() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || location.protocol === 'file:') return;
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const offer = (w: ServiceWorker) =>
        useApp.getState().notify('Versi baru Teh Sore tersedia.', {
          label: 'Muat ulang',
          run: () => w.postMessage('SKIP_WAITING'),
        });
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded) return;
        reloaded = true;
        location.reload();
      });
      // Periksa pembaruan saat tab kembali aktif.
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void reg.update().catch(() => {}));
    } catch {
      /* SW gagal: aplikasi tetap jalan tanpa mode offline */
    }
  });
}
