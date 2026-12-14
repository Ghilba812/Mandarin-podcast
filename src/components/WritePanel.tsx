import { useEffect, useRef, useState } from 'react';
import { grade } from '@/lib/grade';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';

/** Mode Tulis: dikte per kalimat. */
export function WritePanel() {
  const { lesson, index, checked, feedback, hint } = useApp();
  const ansType = useSettings((s) => s.ansType);
  const [answer, setAnswer] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAnswer('');
    input.current?.focus();
  }, [index, lesson?.id]);

  if (!lesson) return null;
  const line = lesson.lines[index];
  const isLast = index >= lesson.lines.length - 1;
  const hintWords = line.w.filter((w) => w.length > 1 && w[1]);

  const check = () => {
    const r = grade(line, answer, ansType);
    useApp.getState().saveScore(index, r.score);
    useApp.getState().setChecked(true, r);
  };
  const next = () => {
    if (!isLast) engine.playLine(index + 1);
  };
  const submit = () => (checked ? next() : check());

  return (
    <div className="write">
      {!checked && (
        <p className="small">
          Kalimat {index + 1} dari {lesson.lines.length}. Dengarkan, lalu ketik {ansType === 'py' ? 'pinyin' : 'hanzi'}-nya.
          Tekan R untuk mendengar lagi.
        </p>
      )}
      <input
        ref={input}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Jawaban"
        placeholder={ansType === 'py' ? 'Ketik pinyin yang kamu dengar (nada tidak wajib)' : 'Ketik hanzi yang kamu dengar'}
      />
      <div className="row2">
        <button className="btn amber" onClick={submit}>
          {checked ? 'Lanjut (Enter)' : 'Cek (Enter)'}
        </button>
        <button
          className="btn"
          onClick={() => useApp.getState().setHint(Math.min(hintWords.length, hint + 1))}
          disabled={checked}
        >
          Petunjuk
        </button>
        <button
          className="btn"
          onClick={() => {
            useApp.getState().setChecked(true);
            next();
          }}
        >
          Lewati
        </button>
      </div>
      <div className="fb">
        {!checked && hint > 0 && (
          <span className="small">
            Petunjuk: {hintWords.slice(0, hint).map((w) => (ansType === 'py' ? w[1] : w[0])).join(' ')} …
          </span>
        )}
        {checked && feedback && (
          <>
            {feedback.words.map((r, k) => (
              <span key={k} className={r.good ? 'g' : 'x'}>
                {ansType === 'py' ? r.word[1] : r.word[0]}{' '}
              </span>
            ))}
            <div className="score">
              Skor {feedback.score}%{feedback.score < 80 ? ' · masuk antrean ulang' : ''}
              {isLast ? ' — pelajaran selesai' : ' — Enter untuk lanjut'}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
