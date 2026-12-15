import { useEffect, useRef, useState } from 'react';
import { AudioLines, FileAudio, Link2, Upload, Video, VideoOff } from 'lucide-react';
import { youtubeId } from '@/lib/text';
import { getMedia } from '@/lib/db';
import { engine } from '@/player/engine';
import { createYouTubeAdapter } from '@/player/youtube';
import { createMediaAdapter } from '@/player/media';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Button } from '@/components/ui/button';

const events = {
  onPlaying: (v: boolean) => useApp.getState().setPlaying(v),
  onError: (m: string) => useApp.getState().notify(m),
};

const SRC_LABEL = { youtube: 'YouTube', file: 'Audio lokal', tts: 'Suara AI' } as const;

/**
 * Viewport media 16:9 di kolom kanan. Pemutar selalu terpasang; "Audio saja"
 * hanya mengecilkan pemutar ke 1 px sehingga suara tetap jalan.
 */
export function MediaPanel() {
  const lessonId = useApp((s) => s.lesson?.id);
  const src = useApp((s) => s.src);
  const ytUrl = useApp((s) => s.ytUrl);
  const mediaRev = useApp((s) => s.mediaRev);
  const fileKind = useApp((s) => s.fileKind);
  const videoOpen = useSettings((s) => s.videoOpen);
  const update = useSettings((s) => s.update);
  if (!lessonId) return null;

  const hasVideo = (src === 'youtube' && !!ytUrl) || (src === 'file' && fileKind === 'video');
  const collapsed = !hasVideo || !videoOpen;

  return (
    <section aria-label="Media" className="rounded-xl border border-hairline bg-surface p-3">
      <div className="mb-2 flex h-8 items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2 text-[13px] font-semibold">
          <span className="size-1.5 shrink-0 rounded-full bg-vermilion" aria-hidden />
          <span className="truncate">{SRC_LABEL[src]}</span>
        </div>
        {hasVideo && (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => update({ videoOpen: !videoOpen })}
            aria-pressed={!videoOpen}
            title={videoOpen ? 'Sembunyikan video; suara tetap diputar' : 'Tampilkan video'}
          >
            {videoOpen ? <VideoOff /> : <Video />}
            {videoOpen ? 'Audio saja' : 'Tampilkan video'}
          </Button>
        )}
      </div>

      <div className={collapsed ? 'media-mount collapsed' : 'media-mount'} aria-hidden={collapsed}>
        {src === 'youtube' && ytUrl && <YouTubePlayer key={`${lessonId}|${ytUrl}`} url={ytUrl} />}
        {src === 'file' && <FilePlayer key={`${lessonId}|${mediaRev}`} lessonId={lessonId} />}
      </div>

      {collapsed && <MediaState />}
    </section>
  );
}

/** Isi panel saat tidak ada video yang tampil. */
function MediaState() {
  const src = useApp((s) => s.src);
  const ytUrl = useApp((s) => s.ytUrl);
  const fileKind = useApp((s) => s.fileKind);
  const playing = useApp((s) => s.playing);
  const open = useApp.getState().openPanel;
  const box = 'flex flex-col items-start gap-3 rounded-lg bg-subtle px-4 py-4';

  if (src === 'youtube' && !ytUrl)
    return (
      <div className={box}>
        <p className="text-[13px] text-ink-2">Pelajaran ini belum punya video YouTube.</p>
        <Button size="sm" variant="outline" onClick={() => open('import', 'youtube')}>
          <Link2 /> Tambah link YouTube
        </Button>
      </div>
    );
  if (src === 'file' && !fileKind)
    return (
      <div className={box}>
        <p className="text-[13px] text-ink-2">Pilih file audio atau video untuk pelajaran ini. File disimpan di browser, cukup sekali.</p>
        <Button size="sm" variant="outline" onClick={() => open('import', 'file')}>
          <Upload /> Pilih file
        </Button>
      </div>
    );
  const Icon = src === 'tts' ? AudioLines : src === 'file' ? FileAudio : Video;
  const text =
    src === 'tts'
      ? 'Suara Mandarin dari browser membacakan kalimat satu per satu.'
      : src === 'file'
        ? 'Audio lokal siap diputar.'
        : 'Video disembunyikan; suara tetap diputar.';
  return (
    <div className="flex items-center gap-3 rounded-lg bg-subtle px-4 py-3">
      <Icon className={playing ? 'size-5 text-accent-ink' : 'size-5 text-ink-2'} aria-hidden />
      <p className="text-[13px] text-ink-2">{text}</p>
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

  return <div ref={host} />;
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
