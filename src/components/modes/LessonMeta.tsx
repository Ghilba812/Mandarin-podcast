import type { Lesson } from '@/lib/types';
import { hasTimes } from '@/lib/lesson/parse';
import { useApp } from '@/store/app';

const TYPE_LABEL = { youtube: 'YouTube', file: 'Audio/video lokal', tts: 'Suara AI' } as const;

/** Kepala pelajaran yang tenang: sumber · level · jumlah kalimat, judul, ringkasan. */
export function LessonMeta({ lesson, compact }: { lesson: Lesson; compact?: boolean }) {
  const meta = [TYPE_LABEL[lesson.source.type], lesson.level, `${lesson.lines.length} kalimat`].filter(Boolean);
  const untimed = lesson.source.type !== 'tts' && !hasTimes(lesson.lines);
  return (
    <div className={compact ? 'mb-4' : 'mb-6 px-1'}>
      <p className="text-xs font-medium text-ink-2">
        {meta.map((m, i) => (
          <span key={i}>
            {i > 0 && <span aria-hidden> · </span>}
            {m}
          </span>
        ))}
      </p>
      {!compact && (
        <>
          <h2 className="mt-1 text-[22px] leading-tight font-semibold text-balance">{lesson.title}</h2>
          {lesson.summary && <p className="mt-2 max-w-[65ch] text-[14px] text-pretty text-ink-2">{lesson.summary}</p>}
          {!lesson.builtin && (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[13px] text-ink-2">
              {lesson.reviewed ? 'Isi sudah kamu periksa.' : 'Isi buatan AI, belum diperiksa. Ketuk ikon pensil di kalimat untuk memperbaiki.'}
              <button
                type="button"
                onClick={() => void useApp.getState().setReviewed(lesson.id, !lesson.reviewed)}
                className="press rounded-sm font-semibold text-ink underline underline-offset-2"
              >
                {lesson.reviewed ? 'Tandai belum diperiksa' : 'Tandai sudah diperiksa'}
              </button>
            </p>
          )}
          {untimed && (
            <p className="mt-2 text-[13px] text-ink-2">Tanpa timestamp: teks tidak ikut bergerak dengan media.</p>
          )}
        </>
      )}
    </div>
  );
}
