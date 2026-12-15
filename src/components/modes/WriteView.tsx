import { useEffect, useRef, useState } from 'react';
import { Check, Lightbulb, ListRestart, Play, RotateCcw, SkipForward, X } from 'lucide-react';
import type { AnswerType, Lesson } from '@/lib/types';
import { grade, type GradeResult } from '@/lib/grade';
import { accuracy, masteredCount, nextInQueue, retryQueue } from '@/lib/stats';
import { Switch } from '@/components/ui/switch';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Segmented } from '../Segmented';
import { Words } from '../Words';

/** Mode Tulis: dikte satu kalimat; diputar lalu berhenti di `e`, jawaban dinilai LCS. */
export function WriteView({ lesson }: { lesson: Lesson }) {
  const index = useApp((s) => s.index);
  const checked = useApp((s) => s.checked);
  const feedback = useApp((s) => s.feedback);
  const hint = useApp((s) => s.hint);
  const session = useApp((s) => s.session);
  const sc = useApp((s) => s.progress.sc);
  const marks = useApp((s) => s.marks);
  const playing = useApp((s) => s.playing);
  const retry = useApp((s) => s.retry);
  const { ansType, pinyin, toneStrict, update } = useSettings();
  const [answer, setAnswer] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const result = useRef<HTMLDivElement>(null);
  // Setelah dicek, pastikan hasil terlihat (di HP keyboard bisa menutupinya).
  useEffect(() => {
    if (checked && feedback) requestAnimationFrame(() => result.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }, [checked, feedback]);

  useEffect(() => {
    setAnswer('');
    input.current?.focus({ preventScroll: true });
  }, [index, lesson.id]);

  const line = lesson.lines[index];
  if (!line) return null;
  const n = lesson.lines.length;
  const isLast = index >= n - 1;
  const hintWords = line.w.filter((w) => w.length > 1 && w[1]);
  const acc = accuracy(session);
  const app = useApp.getState();
  const queue = retryQueue(sc, n);

  const check = () => {
    if (!answer.trim()) return input.current?.focus();
    const r = grade(line, answer, ansType, ansType === 'py' && toneStrict);
    app.saveScore(index, r.score);
    app.setChecked(true, r);
  };
  const next = () => {
    if (retry) {
      const q = retryQueue(useApp.getState().progress.sc, n);
      const to = nextInQueue(q, index);
      if (to == null) {
        app.setRetry(false);
        app.notify(q.length ? 'Tinggal kalimat ini yang di bawah 80%.' : 'Antrean ulang selesai: semua kalimat yang dicoba ≥ 80%.');
        return;
      }
      return engine.playLine(to);
    }
    if (!isLast) engine.playLine(index + 1);
  };
  const startRetry = () => {
    if (!queue.length) return;
    app.setRetry(true);
    engine.playLine(queue[0]);
  };
  const submit = () => (checked ? next() : check());

  return (
    <div className="mx-auto max-w-[760px] pt-2">
      <div className="flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <p className="text-xs font-medium text-ink-2">Dikte</p>
          <p className="num mt-0.5 text-[20px] font-semibold">
            {String(index + 1).padStart(2, '0')}
            <span className="text-ink-2"> / {String(n).padStart(2, '0')}</span>
          </p>
        </div>
        <dl className="flex gap-6 text-right">
          <Stat label="Akurasi sesi" value={acc == null ? '—' : `${acc}%`} />
          <Stat label="Dikuasai ≥80%" value={`${masteredCount(sc, n)}/${n}`} />
        </dl>
      </div>
      <Progress value={((index + (checked ? 1 : 0)) / n) * 100} className="mt-3 h-1 bg-subtle [&>*]:bg-vermilion" aria-label="Progres dikte" />

      {retry ? (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-learn px-4 py-2.5 text-[13px] text-learn-ink">
          <span>
            <span className="font-semibold">Antrean ulang</span> · <span className="num">{queue.length}</span> kalimat di bawah 80%, skor terendah dulu
          </span>
          <Button variant="ghost" size="sm" onClick={() => app.setRetry(false)} className="text-learn-ink">
            <X /> Keluar
          </Button>
        </div>
      ) : (
        queue.length > 0 && (
          <div className="mt-4 flex items-center justify-between gap-3 px-1 text-[13px] text-ink-2">
            <span>
              <span className="num font-semibold text-ink">{queue.length}</span> kalimat masih di bawah 80%.
            </span>
            <Button variant="outline" size="sm" onClick={startRetry}>
              <ListRestart /> Ulangi yang lemah
            </Button>
          </div>
        )
      )}

      <section className="mt-6 rounded-xl border border-hairline bg-surface p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button onClick={() => engine.replay()} aria-label="Putar kalimat (R)">
              {playing ? <RotateCcw /> : <Play className="fill-current" />}
              {playing ? 'Ulang' : 'Putar kalimat'}
              <span className="kbd border-white/30 bg-transparent text-white/80">R</span>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
          {ansType === 'py' && (
            <label className="flex items-center gap-2 text-[13px] text-ink-2" title="Nada salah mengurangi skor. Terima mā atau ma1; ma5/ma0 = netral.">
              <Switch checked={toneStrict} onCheckedChange={(v) => update({ toneStrict: v })} aria-label="Wajib nada" />
              Wajib nada
            </label>
          )}
          <Segmented
            label="Jawab dengan"
            size="sm"
            value={ansType}
            onChange={(v: AnswerType) => update({ ansType: v })}
            options={[
              { value: 'py', label: 'Pinyin' },
              { value: 'hz', label: 'Hanzi' },
            ]}
          />
          </div>
        </div>

        <label htmlFor="dictation" className="sr-only">
          Jawaban
        </label>
        <input
          id="dictation"
          ref={input}
          onFocus={(e) => {
            const el = e.currentTarget;
            if (matchMedia('(pointer: coarse)').matches) setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
          }}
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
          readOnly={checked}
          placeholder={ansType === 'py' ? (toneStrict ? 'Ketik pinyin dengan nada: nǐ hǎo atau ni3 hao3' : 'Ketik pinyin (nada opsional, ü = v)') : 'Ketik hanzi yang kamu dengar'}
          className={cn(
            'mt-5 h-14 w-full rounded-lg border border-hairline bg-ground px-4 text-[20px] outline-none placeholder:text-[15px] placeholder:text-ink-2/80 focus:border-ink focus:bg-surface',
            ansType === 'hz' && 'font-zh',
          )}
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={submit}>
            {checked ? <SkipForward /> : <Check />}
            {checked ? (isLast ? 'Selesai' : 'Lanjut') : 'Cek'}
            <span className="kbd border-white/30 bg-transparent text-white/80">Enter</span>
          </Button>
          {!checked && (
            <Button variant="ghost" onClick={() => app.setHint(Math.min(hintWords.length, hint + 1))} disabled={hint >= hintWords.length}>
              <Lightbulb /> Petunjuk
            </Button>
          )}
          {!checked && (
            <Button
              variant="ghost"
              onClick={() => {
                app.setChecked(true);
                next();
              }}
            >
              Lewati
            </Button>
          )}
          {!checked && hint > 0 && (
            <span className="text-[13px] text-ink-2">
              {hintWords
                .slice(0, hint)
                .map((w) => (ansType === 'py' ? w[1] : w[0]))
                .join(' ')}{' '}
              …
            </span>
          )}
        </div>

        {checked && feedback && (
          <div ref={result} className="mt-6 scroll-mb-6 border-t border-hairline pt-5" aria-live="polite">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-xs font-medium text-ink-2">Hasil</p>
              <p className={cn('num text-[28px] font-semibold', feedback.score >= 80 ? 'text-ok' : 'text-bad')}>
                {feedback.score}%
              </p>
            </div>
            <p className={cn('mt-2 text-[20px] leading-relaxed', ansType === 'hz' && 'font-zh')}>
              {feedback.words.map((r, k) => (
                <span key={k} className={cn('mr-2 inline-block', r.toneBad && 'rounded-sm bg-learn px-0.5')} title={r.toneBad ? 'Nada belum tepat' : undefined}>
                  {r.chars.map((c, j) => (
                    <span key={j} className={c.ok == null ? undefined : c.ok ? 'diff-ok' : 'diff-bad'}>
                      {c.c}
                    </span>
                  ))}
                </span>
              ))}
            </p>
            <p className="mt-1 text-xs text-ink-2">
              <span className="diff-ok font-semibold">Hijau</span> = benar · <span className="diff-bad font-semibold">merah</span> = terlewat atau salah
            </p>
            {feedback.tones && <ToneNote t={feedback.tones} strict={toneStrict} base={feedback.base} score={feedback.score} />}
            <div className="mt-5 rounded-lg bg-subtle px-4 py-3">
              <p className={cn('zh text-[22px]', pinyin === 'off' && 'py-off')}>
                <Words line={line} at={index} marks={marks} pinyin={pinyin} />
              </p>
              {line.tr && <p className="mt-1 text-[14px] text-pretty text-ink-2">{line.tr}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ink-2">{label}</dt>
      <dd className="num text-[20px] font-semibold">{value}</dd>
    </div>
  );
}

/** Umpan balik nada. Di mode biasa hanya informasi; dengan Wajib Nada ikut mengurangi skor. */
function ToneNote({ t, strict, base, score }: { t: NonNullable<GradeResult['tones']>; strict: boolean; base?: number; score: number }) {
  if (t.untoned)
    return (
      <p className="mt-2 text-[13px] text-ink-2">
        {strict ? 'Wajib nada aktif: jawaban tanpa nada dihitung salah nada.' : 'Tulis nada (mā atau ma1) untuk mendapat umpan balik nada.'}
      </p>
    );
  if (!t.total) return null;
  if (!t.wrong) return <p className="mt-2 text-[13px] text-ok">Semua nada tepat ({t.total} suku kata).</p>;
  return (
    <div className="mt-2 text-[13px] text-pretty">
      <span className="font-semibold text-learn-ink">
        Nada: {t.wrong} dari {t.total} suku kata belum tepat
      </span>
      <span className="text-ink-2">
        {' '}
        —{' '}
        {t.errors.slice(0, 4).map((e, k) => (
          <span key={k}>
            {k > 0 && ', '}
            <s>{e.got}</s> → <span className="font-semibold text-ink">{e.want}</span>
          </span>
        ))}
        {t.errors.length > 4 && ' …'}
      </span>
      <span className="block text-xs text-ink-2">
        {strict && base != null ? `Skor huruf ${base}% → ${score}% karena nada. ` : 'Tidak memengaruhi skor (Wajib nada mati). '}
        Pembanding: nada asli kata, tanpa perubahan nada (sandhi).
      </span>
    </div>
  );
}
