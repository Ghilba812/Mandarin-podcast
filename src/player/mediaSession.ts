import { useApp } from '@/store/app';
import { engine } from './engine';

/**
 * Media Session API (progressive enhancement): judul pelajaran + kalimat di notifikasi/layar kunci,
 * tombol putar/jeda/kalimat sebelumnya/berikutnya. Untuk YouTube, kontrol layar kunci bergantung
 * pada browser dan pemutar YouTube sendiri; tidak dijanjikan bekerja.
 */
export function initMediaSession() {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  const ms = navigator.mediaSession;
  const safe = (action: MediaSessionAction, fn: MediaSessionActionHandler) => {
    try {
      ms.setActionHandler(action, fn);
    } catch {
      /* aksi tidak didukung browser ini */
    }
  };
  safe('play', () => !useApp.getState().playing && engine.toggle());
  safe('pause', () => useApp.getState().playing && engine.toggle());
  safe('previoustrack', () => engine.prev());
  safe('nexttrack', () => engine.next());
  safe('seekbackward', () => engine.seekBy(-5));
  safe('seekforward', () => engine.seekBy(5));

  let last = '';
  useApp.subscribe((s) => {
    ms.playbackState = s.playing ? 'playing' : 'paused';
    const l = s.lesson;
    if (!l) return;
    const line = l.lines[s.index];
    const key = `${l.id}:${s.index}`;
    if (key === last || !line) return;
    last = key;
    ms.metadata = new MediaMetadata({
      title: line.zh,
      artist: l.title,
      album: `Teh Sore · kalimat ${s.index + 1}/${l.lines.length}`,
      artwork: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    });
  });
}
