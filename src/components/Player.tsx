import { useEffect, useRef, useState } from 'react';
import { youtubeId } from '@/lib/text';
import { getMedia } from '@/lib/db';
import { engine } from '@/player/engine';
import { createYouTubeAdapter } from '@/player/youtube';
import { createMediaAdapter } from '@/player/media';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';

const events = {
  onPlaying: (v: boolean) => useApp.getState().setPlaying(v),
  onError: (m: string) => useApp.getState().notify(m),
};

/**
 * Pemutar media sesuai sumber aktif (YouTube / file lokal), di kotak video mini
 * yang mengambang. Disembunyikan (tetap berbunyi) bila tombol Video mati atau file berupa audio.
 */
export function Player() {
  const lessonId = useApp((s) => s.lesson?.id);
  const src = useApp((s) => s.src);
  const ytUrl = useApp((s) => s.ytUrl);
  const mediaRev = useApp((s) => s.mediaRev);
  const fileKind = useApp((s) => s.fileKind);
  const showVideo = useSettings((s) => s.showVideo);
  if (!lessonId) return null;
  const visible = showVideo && ((src === 'youtube' && !!ytUrl) || (src === 'file' && fileKind === 'video'));
  return (
    <div className={visible ? 'mini' : 'mini off'} aria-hidden={!visible}>
      {src === 'youtube' && ytUrl && <YouTubePlayer key={`${lessonId}|${ytUrl}`} url={ytUrl} />}
      {src === 'file' && <FilePlayer key={`${lessonId}|${mediaRev}`} lessonId={lessonId} />}
    </div>
  );
}

function YouTubePlayer({ url }: { url: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = youtubeId(url);
    if (!id || !host.current) return;
    let cancelled = false;
    const el = document.createElement('div');
    host.current.appendChild(el);
    createYouTubeAdapter(el, id, events)
      .then((a) => (cancelled ? a.destroy() : engine.attach(a)))
      .catch(() => events.onError('Pemutar YouTube tidak bisa dimuat. Periksa koneksi, dan buka lewat https.'));
    return () => {
      cancelled = true;
      engine.detach();
      el.remove();
    };
  }, [url]);

  return <div className="ratio" ref={host} />;
}

function FilePlayer({ lessonId }: { lessonId: string }) {
  const [url, setUrl] = useState('');
  const [isVideo, setIsVideo] = useState(false);
  const media = useRef<HTMLMediaElement | null>(null);

  useEffect(() => {
    let u = '';
    let cancelled = false;
    getMedia(lessonId)
      .then((b) => {
        if (cancelled) return;
        const kind = !b ? null : b.type.startsWith('video') ? 'video' : 'audio';
        useApp.getState().setFileKind(kind);
        if (!b) return;
        u = URL.createObjectURL(b);
        setIsVideo(kind === 'video');
        setUrl(u);
      })
      .catch(() => useApp.getState().setFileKind(null));
    return () => {
      cancelled = true;
      if (u) URL.revokeObjectURL(u);
      useApp.getState().setFileKind(null);
    };
  }, [lessonId]);

  useEffect(() => {
    if (!url || !media.current) return;
    engine.attach(createMediaAdapter(media.current, events));
    return () => engine.detach();
  }, [url]);

  if (!url) return null;
  return isVideo ? (
    <video ref={(el) => void (media.current = el)} src={url} playsInline preload="metadata" />
  ) : (
    <audio ref={(el) => void (media.current = el)} src={url} preload="metadata" />
  );
}
