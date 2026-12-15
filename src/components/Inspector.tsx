import { BookmarkCheck, BookmarkPlus, Play, Volume2 } from 'lucide-react';
import { MASTERY, masteryOf, type Mastery } from '@/lib/mastery';
import { RULE_TEXT, wordSandhi } from '@/lib/sandhi';
import { readyToMaster } from '@/lib/vocab';
import { formatClock } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { Button } from '@/components/ui/button';
import { Segmented } from './Segmented';
import { DictBox } from './DictBox';

/** Inspektur Kata: kata yang diklik — arti, kalimat asal, lafal, status, simpan. */
export function Inspector() {
  const picked = useApp((s) => s.picked);
  const lesson = useApp((s) => s.lesson);
  const marks = useApp((s) => s.marks);
  const saved = useApp((s) => !!s.picked && s.vocab.some((v) => v.hz === s.picked!.word[0]));
  const vocab = useApp((s) => s.vocab);

  if (!picked || !lesson)
    return (
      <section aria-label="Inspektur Kata" className="rounded-xl border border-hairline bg-surface p-5">
        <h2 className="text-[13px] font-semibold">Inspektur Kata</h2>
        <p className="mt-1 text-[13px] text-pretty text-ink-2">
          Klik kata di transkrip untuk melihat pinyin, arti, dan kalimat asalnya.
        </p>
        <dl className="mt-4 grid gap-2 text-[13px]">
          <Legend m="baru" text="belum dikenal" />
          <Legend m="belajar" text="sedang dipelajari" />
          <Legend m="hafal" text="sudah dikuasai" />
        </dl>
      </section>
    );

  const [hz, py, tr] = picked.word;
  const m = masteryOf(marks, hz);
  const line = lesson.lines[picked.line];
  const count = lesson.lines.reduce((n, l) => n + l.w.filter((w) => w[0] === hz).length, 0);
  const app = useApp.getState();
  const k = line ? line.w.findIndex((w) => w === picked.word || (w[0] === hz && w[1] === py)) : -1;
  const sd = line && k >= 0 ? wordSandhi(line.w.map((w) => [w[0], w[1] ?? ''] as [string, string]), k) : null;
  const item = vocab.find((v) => v.hz === hz);
  const ready = !!item && readyToMaster(item) && m !== 'hafal';

  return (
    <section aria-label={`Inspektur Kata: ${hz}`} className="rounded-xl border border-hairline bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div key={`${hz}-${m}`} className="pop font-zh text-[44px] leading-[1.15] font-semibold">{hz}</div>
          <div className="mt-1 text-[15px] font-semibold text-accent-ink">{py}</div>
          {sd && (
            <div className="mt-1 text-xs text-ink-2" title={sd.hints.map((h) => RULE_TEXT[h.rule]).join('; ')}>
              Diucapkan <span className="font-semibold text-ink">{sd.read}</span> · {RULE_TEXT[sd.hints[0].rule]}
            </div>
          )}
        </div>
        <Button variant="outline" size="icon" onClick={() => engine.speak(hz, 0.7)} aria-label={`Lafalkan ${hz}`} title="Lafalkan">
          <Volume2 />
        </Button>
      </div>
      <p className="mt-3 text-[15px] leading-snug text-pretty">{tr || 'Arti belum ada di pelajaran ini.'}</p>
      <DictBox hz={hz} />

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-ink-2">
          <span>Status</span>
          <span className="flex gap-1" aria-hidden>
            <span className="kbd">1</span>
            <span className="kbd">2</span>
            <span className="kbd">3</span>
          </span>
        </div>
        <Segmented
          label={`Status ${hz}`}
          value={m}
          onChange={(v: Mastery) => void app.setMastery(hz, v)}
          options={MASTERY.map((x) => ({ value: x.id, label: x.label }))}
          className="flex w-full [&>*]:flex-1"
        />
        <p className="mt-2 text-xs text-ink-2">Berlaku untuk semua kemunculan kata ini · {count}× di pelajaran ini</p>
        {item && (item.ok || item.bad) ? (
          <p className="num mt-1 text-xs text-ink-2">
            Ulasan: {item.ok ?? 0} ingat · {item.bad ?? 0} lupa{item.last && ` · terakhir ${item.last}`}
          </p>
        ) : null}
        {ready && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-md bg-subtle px-3 py-2 text-xs">
            <span>Diingat {item!.streak}× berturut-turut setelah jeda panjang. Tandai Hafal?</span>
            <Button size="xs" variant="outline" onClick={() => void app.setMastery(hz, 'hafal')}>
              Tandai Hafal
            </Button>
          </div>
        )}
      </div>

      <Button
        className="mt-4 w-full"
        variant={saved ? 'outline' : 'default'}
        onClick={() => void app.toggleVocab(picked.word, picked.line)}
        title={saved ? 'Klik untuk menghapus dari Bank Kata' : 'Simpan (S)'}
      >
        {saved ? <BookmarkCheck /> : <BookmarkPlus />}
        {saved ? 'Tersimpan di Bank Kata' : 'Simpan ke Bank Kata'}
        {!saved && <span className="kbd ml-auto border-white/30 bg-transparent text-white/80">S</span>}
      </Button>

      {line && (
        <figure className="mt-5 border-t border-hairline pt-4">
          <figcaption className="mb-1.5 flex items-center justify-between text-xs font-semibold text-ink-2">
            <span>Kalimat asal · #{picked.line + 1}</span>
            <Button variant="ghost" size="xs" onClick={() => engine.playLine(picked.line)} aria-label="Putar kalimat asal">
              <Play />
              <span className="num">{line.s != null ? formatClock(line.s) : 'Putar'}</span>
            </Button>
          </figcaption>
          <p className="font-zh text-[17px] leading-relaxed">
            {line.w.map((w, k) => (
              <span key={k} className={w[0] === hz ? 'rounded-sm bg-learn px-0.5 text-learn-ink' : undefined}>
                {w[0]}
              </span>
            ))}
          </p>
          {line.tr && <p className="mt-1 text-[13px] text-pretty text-ink-2">{line.tr}</p>}
        </figure>
      )}
    </section>
  );
}

function Legend({ m, text }: { m: Mastery; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <dt className="zh py-off w-16 text-base">
        <span className="w" data-m={m}>
          茶
        </span>
      </dt>
      <dd className="text-ink-2">
        <b className="font-semibold text-ink">{MASTERY.find((x) => x.id === m)?.label}</b> — {text}
      </dd>
    </div>
  );
}
