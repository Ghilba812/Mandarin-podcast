import { useState, type FormEvent } from 'react';
import type { Lesson } from '@/lib/types';
import { isTimed } from '@/lib/lesson/parse';
import { youtubeId } from '@/lib/text';
import { useApp } from '@/store/app';

const TYPE_LABEL = { youtube: 'YouTube', file: 'File audio/video', tts: 'Suara mesin' } as const;

export function LessonHeader({ lesson }: { lesson: Lesson }) {
  const changeSource = useApp((s) => s.changeSource);
  const [editing, setEditing] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const bad = lesson.lines.filter((l) => l.bad).length;
  const meta = [
    TYPE_LABEL[lesson.source.type],
    lesson.level,
    `${lesson.lines.length} kalimat`,
    bad ? `${bad} kalimat bermasalah (!)` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!youtubeId(url)) return setError('Link YouTube tidak dikenali.');
    await changeSource(url.trim());
    setEditing(false);
  };

  return (
    <>
      <h1>{lesson.title}</h1>
      <div className="meta">
        {meta}
        {lesson.summary ? ` — ${lesson.summary}` : ''}
        {lesson.source.type !== 'tts' && !isTimed(lesson) && ' · Tanpa timestamp: video diputar biasa, teks tidak ikut bergerak.'}{' '}
        {!lesson.builtin && (
          <button
            className="del"
            onClick={() => {
              setUrl(lesson.source.url ?? '');
              setError('');
              setEditing((v) => !v);
            }}
          >
            Ganti link video
          </button>
        )}
      </div>
      {editing && (
        <form className="linkform" onSubmit={submit}>
          <input
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError('');
            }}
            placeholder="Tempel link YouTube baru"
            aria-label="Link YouTube baru"
            autoFocus
          />
          <button className="b pri sm">Simpan</button>
        </form>
      )}
      {error && <div className="err">{error}</div>}
    </>
  );
}
