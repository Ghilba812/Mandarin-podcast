import { useEffect, useRef, useState } from 'react';
import type { Lesson } from '@/lib/types';
import { youtubeId } from '@/lib/text';
import { getMedia, putMedia } from '@/lib/db';
import { engine } from '@/player/engine';
import { createYouTubeAdapter } from '@/player/youtube';
import { createMediaAdapter } from '@/player/media';
import { useApp } from '@/store/app';

const events = {
  onPlaying: (v: boolean) => useApp.getState().setPlaying(v),
};

/** Area pemutar. Dipasang ulang (key) setiap pelajaran berganti. */
export function Stage({ lesson }: { lesson: Lesson }) {
  const { type } = lesson.source;
  if (type === 'youtube') return <YouTubeStage lesson={lesson} />;
  if (type === 'file') return <FileStage lesson={lesson} />;
  return (
    <div className="stage soft">
      <b>Suara mesin (TTS).</b> Tekan Putar; kalimat dibacakan satu per satu. Terbaik di Chrome atau Edge yang punya
      suara Mandarin.
    </div>
  );
}

function YouTubeStage({ lesson }: { lesson: Lesson }) {
  const host = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const id = youtubeId(lesson.source.url);
    if (!id || !host.current) return;
    let cancelled = false;
    const el = document.createElement('div');
    host.current.appendChild(el);
    createYouTubeAdapter(el, id, { ...events, onError: setError })
      .then((a) => (cancelled ? a.destroy() : engine.attach(a)))
      .catch(() => setError('Pemutar YouTube tidak bisa dimuat. Periksa koneksi, dan buka lewat https.'));
    return () => {
      cancelled = true;
      engine.detach();
      el.remove();
    };
  }, [lesson.source.url]);

  return (
    <>
      <div className="stage">
        <div className="ratio" ref={host} />
      </div>
      {error && <div className="err">{error}</div>}
    </>
  );
}

function FileStage({ lesson }: { lesson: Lesson }) {
  const [blob, setBlob] = useState<Blob | null | undefined>(undefined);
  const [url, setUrl] = useState('');
  const media = useRef<HTMLMediaElement | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getMedia(lesson.id)
      .then((b) => setBlob(b ?? null))
      .catch(() => setBlob(null));
  }, [lesson.id]);

  useEffect(() => {
    if (!blob) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  useEffect(() => {
    if (!url || !media.current) return;
    engine.attach(createMediaAdapter(media.current, events));
    return () => engine.detach();
  }, [url]);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    await putMedia(lesson.id, f).catch(() => {});
    setBlob(f);
  };

  if (blob === undefined) return <div className="stage soft">Memuat file…</div>;
  if (!blob)
    return (
      <div className="stage soft">
        Pelajaran ini memakai file <b>{lesson.source.name || 'audio/video'}</b>.{' '}
        <button className="b pri" onClick={() => picker.current?.click()}>
          Pilih file
        </button>
        <div className="small">File disimpan di browser ini, jadi cukup dipilih sekali.</div>
        <input ref={picker} type="file" accept="audio/*,video/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
    );

  const isAudio = blob.type.startsWith('audio');
  return (
    <div className={isAudio ? 'stage soft' : 'stage'}>
      {url &&
        (isAudio ? (
          <audio ref={(el) => void (media.current = el)} src={url} controls preload="metadata" />
        ) : (
          <video ref={(el) => void (media.current = el)} src={url} controls playsInline preload="metadata" />
        ))}
    </div>
  );
}
