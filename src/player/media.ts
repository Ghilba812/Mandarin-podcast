import type { AdapterEvents, MediaAdapter } from './types';

/** Bungkus elemen <audio>/<video> yang sudah punya src. */
export function createMediaAdapter(el: HTMLMediaElement, ev: AdapterEvents): MediaAdapter {
  const onPlay = () => ev.onPlaying(true);
  const onStop = () => ev.onPlaying(false);
  el.addEventListener('play', onPlay);
  el.addEventListener('pause', onStop);
  el.addEventListener('ended', onStop);
  return {
    kind: 'media',
    play: () => void el.play().catch(() => {}),
    pause: () => el.pause(),
    seek: (t) => {
      el.currentTime = Math.max(0, t);
    },
    time: () => el.currentTime,
    duration: () => (Number.isFinite(el.duration) ? el.duration : 0),
    setRate: (r) => {
      el.playbackRate = r;
    },
    destroy: () => {
      el.pause();
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onStop);
      el.removeEventListener('ended', onStop);
    },
  };
}
