import type { AdapterEvents, MediaAdapter } from './types';

let apiPromise: Promise<typeof YT> | null = null;

/** Muat YouTube IFrame API sekali. */
export function loadYouTubeApi(): Promise<typeof YT> {
  apiPromise ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    (window as unknown as { onYouTubeIframeAPIReady: () => void }).onYouTubeIframeAPIReady = () => resolve(window.YT);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => {
      apiPromise = null;
      reject(new Error('Gagal memuat YouTube'));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

const ERRORS: Record<number, string> = {
  2: 'ID video tidak valid.',
  5: 'Video tidak bisa diputar di pemutar HTML5.',
  100: 'Video tidak ditemukan atau dijadikan privat.',
  101: 'Pemilik video mematikan pemutaran di situs lain. Unduh audionya lalu pakai source.type "file".',
  150: 'Pemilik video mematikan pemutaran di situs lain. Unduh audionya lalu pakai source.type "file".',
  153: 'YouTube menolak pemutaran dari alamat ini. Buka aplikasi lewat https (bukan file://).',
};

/** Buat pemutar YouTube di dalam `el`. Resolve setelah pemutar siap. */
export async function createYouTubeAdapter(el: HTMLElement, videoId: string, ev: AdapterEvents): Promise<MediaAdapter> {
  const api = await loadYouTubeApi();
  return new Promise((resolve) => {
    const player = new api.Player(el, {
      videoId,
      playerVars: { playsinline: 1, rel: 0, cc_load_policy: 0 },
      events: {
        onReady: () =>
          resolve({
            kind: 'youtube',
            play: () => player.playVideo(),
            pause: () => player.pauseVideo(),
            seek: (t) => player.seekTo(Math.max(0, t), true),
            time: () => (typeof player.getCurrentTime === 'function' ? player.getCurrentTime() : 0),
            duration: () => (typeof player.getDuration === 'function' ? player.getDuration() || 0 : 0),
            setRate: (r) => {
              // YouTube hanya menerima kecepatan tertentu; pilih yang terdekat.
              const rates = typeof player.getAvailablePlaybackRates === 'function' ? player.getAvailablePlaybackRates() : [];
              const best = rates.length ? rates.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)) : r;
              player.setPlaybackRate(best);
            },
            destroy: () => {
              try {
                player.destroy();
              } catch {
                /* sudah dihancurkan */
              }
            },
          }),
        onStateChange: (e) => {
          if (e.data === api.PlayerState.PLAYING) ev.onPlaying(true);
          else if (e.data === api.PlayerState.PAUSED || e.data === api.PlayerState.ENDED) ev.onPlaying(false);
        },
        onError: (e) => ev.onError?.(ERRORS[e.data as number] ?? `Video tidak bisa diputar (kode ${e.data}).`),
      },
    });
  });
}
