import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { SourceType } from '@/lib/types';
import { formatClock } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';

const SOURCES: { id: SourceType; label: string }[] = [
  { id: 'youtube', label: '▶ YouTube' },
  { id: 'file', label: '📁 Audio Lokal' },
  { id: 'tts', label: '🗣 Suara AI' },
];

/** Dock pemutar di bawah layar. */
export function Dock() {
  const playing = useApp((s) => s.playing);
  const src = useApp((s) => s.src);
  const ytUrl = useApp((s) => s.ytUrl);
  const fileKind = useApp((s) => s.fileKind);
  const { rate, loop, autoScroll, showVideo, update } = useSettings();
  const picker = useRef<HTMLInputElement>(null);
  const ytInput = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState('');
  const dock = useRef<HTMLElement>(null);

  // Tinggi dock (berubah saat membungkus di layar sempit) → --dock-h untuk video mini, panel kata, dan padding halaman.
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--dock-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const choose = (id: SourceType) => {
    engine.pauseAll();
    useApp.getState().setSrc(id);
    if (id === 'youtube' && !ytUrl) {
      useApp.getState().notify('Tempel link YouTube di kolom kanan bawah, lalu tekan Muat.');
      ytInput.current?.focus();
    }
    if (id === 'tts') useApp.getState().notify('Suara AI: tekan Putar untuk membacakan kalimat berurutan.');
  };

  const play = () => {
    if (src === 'file' && !fileKind) return picker.current?.click();
    if (src === 'youtube' && !ytUrl) return ytInput.current?.focus();
    engine.toggle();
  };

  const load = async (e: FormEvent) => {
    e.preventDefault();
    const err = await useApp.getState().loadYouTube(link);
    if (err) return useApp.getState().notify(err);
    setLink('');
    update({ showVideo: true });
    useApp.getState().notify('Video YouTube dimuat.');
  };

  const hasVideo = (src === 'youtube' && !!ytUrl) || (src === 'file' && fileKind === 'video');

  return (
    <footer className="dock" ref={dock}>
      <div className="dock-in">
        <div className="dock-g">
          <div className="seg" role="group" aria-label="Sumber suara">
            {SOURCES.map((s) => (
              <button key={s.id} aria-pressed={src === s.id} onClick={() => choose(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <button className="dbtn pri" onClick={play}>
            {playing ? '⏸ Jeda' : '▶ Putar'}
          </button>
          <button
            className="dbtn"
            onClick={() => engine.seekBy(-5)}
            title={src === 'tts' ? 'Kalimat sebelumnya' : 'Mundur 5 detik'}
          >
            −5d
          </button>
          <button className="dbtn" onClick={() => engine.seekBy(5)} title={src === 'tts' ? 'Kalimat berikutnya' : 'Maju 5 detik'}>
            +5d
          </button>
          <Clock />
          <select
            className="dsel"
            value={rate}
            onChange={(e) => update({ rate: Number(e.target.value) })}
            aria-label="Kecepatan"
          >
            {[0.5, 0.75, 1, 1.25].map((r) => (
              <option key={r} value={r}>
                {r}×
              </option>
            ))}
          </select>
          <button className="dbtn" aria-pressed={loop} onClick={() => update({ loop: !loop })} title="Ulang kalimat aktif terus">
            🔁 Loop
          </button>
          <button className="dbtn" aria-pressed={autoScroll} onClick={() => update({ autoScroll: !autoScroll })}>
            ⇅ Auto-scroll
          </button>
          <button
            className="dbtn"
            aria-pressed={showVideo && hasVideo}
            disabled={!hasVideo}
            onClick={() => update({ showVideo: !showVideo })}
            title={hasVideo ? 'Tampilkan/sembunyikan video mini' : 'Tidak ada video untuk sumber ini'}
          >
            🎥 Video
          </button>
          {src === 'file' && (
            <button className="dbtn" onClick={() => picker.current?.click()}>
              📂 {fileKind ? 'Ganti file' : 'Pilih file'}
            </button>
          )}
          <input
            ref={picker}
            type="file"
            accept="audio/*,video/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void useApp.getState().setMedia(f).then(() => useApp.getState().notify(`File dimuat: ${f.name}`));
            }}
          />
        </div>
        <form className="dock-yt" onSubmit={load}>
          <input
            ref={ytInput}
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="Tempel link YouTube…"
            aria-label="Link YouTube"
            inputMode="url"
          />
          <button className="dbtn">Muat</button>
        </form>
      </div>
    </footer>
  );
}

/** Waktu berjalan; untuk Suara AI menampilkan nomor kalimat. */
function Clock() {
  const src = useApp((s) => s.src);
  const index = useApp((s) => s.index);
  const total = useApp((s) => s.lesson?.lines.length ?? 0);
  const [t, setT] = useState({ now: 0, dur: 0 });

  useEffect(() => {
    if (src === 'tts') return;
    const id = setInterval(() => setT({ now: engine.time(), dur: engine.duration() }), 250);
    return () => clearInterval(id);
  }, [src]);

  return (
    <span className="clock" aria-live="off">
      {src === 'tts' ? `Kalimat ${index + 1} / ${total}` : `${formatClock(t.now)} / ${formatClock(t.dur)}`}
    </span>
  );
}
