import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Download, Play, Search, Trash2, Volume2 } from 'lucide-react';
import { MASTERY, masteryOf } from '@/lib/mastery';
import { checkWordAnswer, dueCount, filterVocab, type VocabFilter, INTERVALS, nextDue, studyDeck, toCsv, type VocabItem } from '@/lib/vocab';
import { formatClock, today } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { useSettings, type CardMode } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Segmented } from './Segmented';

/** Bank Kata: Ulasan Hari Ini (Leitner) + Semua Kosakata. */
export function VocabDialog() {
  const open = useApp((s) => s.panel === 'vocab');
  const vocab = useApp((s) => s.vocab);
  const t = today();
  const due = dueCount(vocab, t);
  const [tab, setTab] = useState('review');

  // Tab awal dipilih hanya saat dialog dibuka, bukan setiap kali jumlah kata berubah.
  useEffect(() => {
    if (open) setTab(due || !vocab.length ? 'review' : 'all');
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && useApp.getState().openPanel(null)}>
      <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[760px]">
        <DialogHeader className="border-b border-hairline px-6 pt-5 pb-4">
          <DialogTitle className="text-[16px] font-semibold">Bank Kata</DialogTitle>
          <DialogDescription className="text-[13px]">
            Ulasan berjarak Leitner: <span className="num">{INTERVALS.join(' · ')}</span> hari.
          </DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0">
          <div className="px-6 pt-4">
            <TabsList>
              <TabsTrigger value="review" className="px-3">
                Ulasan Hari Ini <span className="num ml-1 text-xs text-ink-2">{due}</span>
              </TabsTrigger>
              <TabsTrigger value="all" className="px-3">
                Semua Kosakata <span className="num ml-1 text-xs text-ink-2">{vocab.length}</span>
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="review" className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <Review key={open ? 'o' : 'c'} />
          </TabsContent>
          <TabsContent value="all" className="flex min-h-0 flex-1 flex-col px-6 py-5">
            <AllWords />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function Review() {
  const vocab = useApp((s) => s.vocab);
  const app = useApp.getState();
  const t = today();
  const [deck, setDeck] = useState<string[] | null>(null);
  const [free, setFree] = useState(false);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [tally, setTally] = useState({ ok: 0, again: 0 });
  const mode = useSettings((s) => s.cardMode);
  const listen = mode === 'audio' || mode === 'dikte';

  // Kartu diambil sekali per sesi agar urutan tidak berubah saat dinilai.
  useEffect(() => {
    const d = studyDeck(useApp.getState().vocab, today());
    setDeck(d.due ? d.cards.map((v) => v.hz) : []);
  }, []);

  const cards = (deck ?? []).map((hz) => vocab.find((v) => v.hz === hz)).filter((v): v is VocabItem => !!v);
  const c = cards[i];

  // Mode Dengar/Dikte: kata dibacakan saat kartu muncul.
  const hz = c?.hz;
  useEffect(() => {
    if (hz && listen) engine.speak(hz, 0.7);
  }, [hz, listen]);

  const grade = async (ok: boolean) => {
    if (!c) return;
    await app.reviewVocab(c.hz, ok);
    setTally((x) => (ok ? { ...x, ok: x.ok + 1 } : { ...x, again: x.again + 1 }));
    setFlip(false);
    setI((k) => k + 1);
  };

  useEffect(() => {
    if (!c) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea') || mode === 'dikte') return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        setFlip((f) => !f);
      } else if (flip && e.key === '1') void grade(false);
      else if (flip && e.key === '2') void grade(true);
    };
    addEventListener('keydown', onKey, true);
    return () => removeEventListener('keydown', onKey, true);
  });

  if (!vocab.length)
    return (
      <Empty
        title="Bank Kata masih kosong"
        text="Klik kata di transkrip, lalu tekan Simpan ke Bank Kata (atau tombol S). Kata akan muncul di sini untuk diulas."
        action={
          <Button onClick={() => app.openPanel(null)}>
            <BookOpen /> Mulai membaca
          </Button>
        }
      />
    );

  if (deck && !cards.length && !free) {
    const nd = nextDue(vocab, t);
    return (
      <Empty
        title="Tidak ada kata jatuh tempo hari ini"
        text={nd ? `Ulasan berikutnya: ${nd}. Kamu tetap bisa latihan bebas dengan semua kata.` : 'Kamu tetap bisa latihan bebas dengan semua kata.'}
        action={
          <Button
            variant="outline"
            onClick={() => {
              setDeck([...vocab].sort((a, b) => b.added - a.added).map((v) => v.hz));
              setFree(true);
              setI(0);
            }}
          >
            Latihan bebas
          </Button>
        }
      />
    );
  }

  if (deck && i >= cards.length)
    return (
      <Empty
        title="Sesi selesai"
        text={`${tally.ok} diingat · ${tally.again} diulang besok.${free ? ' Latihan bebas juga memperbarui jadwal Leitner.' : ''}`}
        action={<Button onClick={() => app.openPanel(null)}>Kembali belajar</Button>}
      />
    );

  if (!c) return null;
  const parts = c.zh.split(c.hz);

  return (
    <div className="mx-auto max-w-[520px]">
      <div className="flex items-center justify-between text-xs font-medium text-ink-2">
        <span>{free ? 'Latihan bebas' : 'Jatuh tempo hari ini'}</span>
        <span className="num">
          {i + 1} / {cards.length}
        </span>
      </div>
      <Progress value={(i / cards.length) * 100} className="mt-2 h-1" aria-label="Progres ulasan" />
      <Segmented
        label="Jenis kartu"
        size="sm"
        value={mode}
        onChange={(v: CardMode) => {
          useSettings.getState().update({ cardMode: v });
          setFlip(false);
        }}
        options={[
          { value: 'hz' as CardMode, label: 'Hanzi → arti' },
          { value: 'tr' as CardMode, label: 'Arti → hanzi' },
          { value: 'audio' as CardMode, label: 'Dengar' },
          { value: 'dikte' as CardMode, label: 'Dikte' },
        ]}
        className="mt-4 flex w-full overflow-x-auto [&>*]:flex-1"
      />

      {mode === 'dikte' ? (
        <DictateCard key={c.hz} item={c} parts={parts} onGrade={(ok) => void grade(ok)} />
      ) : (
        <FlipCard key={c.hz} item={c} parts={parts} mode={mode} flip={flip} onFlip={() => setFlip((f) => !f)} onGrade={(ok) => void grade(ok)} />
      )}

      {mode !== 'dikte' && <div className="mt-4 flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => engine.speak(c.hz, 0.7)} aria-label={`Lafalkan ${c.hz}`}>
          <Volume2 /> Suara
        </Button>
        {flip ? (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => void grade(false)} title="Ulangi besok">
              Ulangi <span className="kbd">1</span>
            </Button>
            <Button onClick={() => void grade(true)} title="Naik satu kotak Leitner">
              Ingat <span className="kbd border-white/30 bg-transparent text-white/80">2</span>
            </Button>
          </div>
        ) : (
          <Button variant="outline" onClick={() => setFlip(true)}>
            Tampilkan jawaban
          </Button>
        )}
      </div>}
    </div>
  );
}

function AllWords() {
  const vocab = useApp((s) => s.vocab);
  const marks = useApp((s) => s.marks);
  const [q, setQ] = useState('');
  const [m, setM] = useState<VocabFilter>('all');
  const rows = useMemo(() => filterVocab(vocab, q, m, marks), [vocab, q, m, marks]);
  const app = useApp.getState();
  const t = today();

  const exportCsv = () => {
    if (!vocab.length) return app.notify('Belum ada kosakata untuk diekspor.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(rows.length ? rows : vocab)], { type: 'text/csv;charset=utf-8' }));
    a.download = `teh-sore-kosakata-${t}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const go = async (v: VocabItem) => {
    app.openPanel(null);
    if (app.lesson?.id !== v.lesson) {
      if (!app.lessons.some((l) => l.id === v.lesson)) return app.notify('Pelajaran asal kata ini sudah dihapus.');
      await app.openLesson(v.lesson);
    }
    engine.playLine(v.line);
  };

  if (!vocab.length)
    return (
      <Empty
        title="Belum ada kosakata"
        text="Simpan kata dari Inspektur Kata untuk membangun bank katamu sendiri."
        action={<Button onClick={() => app.openPanel(null)}>Kembali ke transkrip</Button>}
      />
    );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[180px] flex-1">
          <span className="sr-only">Cari kata</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-2" aria-hidden />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari hanzi, pinyin, atau arti"
            className="h-10 w-full rounded-md border border-hairline bg-surface pr-3 pl-9 text-[13px] outline-none focus:border-ink"
          />
        </label>
        <Segmented
          label="Saring status"
          size="sm"
          value={m}
          onChange={setM}
          options={[
            { value: 'all' as VocabFilter, label: 'Semua' },
            ...MASTERY.map((x) => ({ value: x.id as VocabFilter, label: x.label })),
            { value: 'sulit' as VocabFilter, label: 'Sering lupa', title: 'Lupa ≥ 2× dan lupa ≥ ingat' },
            { value: 'siap' as VocabFilter, label: 'Siap Hafal', title: 'Diingat ≥ 3× berturut-turut, kotak ≥ 4' },
          ]}
          className="max-w-full overflow-x-auto"
        />
        <Button variant="outline" size="sm" className="h-10" onClick={exportCsv}>
          <Download /> Ekspor CSV (UTF-8)
        </Button>
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-lg border border-hairline bg-surface">
        <table className="w-full text-left text-[13px]">
          <thead className="sticky top-0 z-[1] bg-surface text-xs text-ink-2">
            <tr className="border-b border-hairline">
              <th className="px-3 py-2 font-semibold">Kata</th>
              <th className="hidden px-3 py-2 font-semibold sm:table-cell">Arti</th>
              <th className="px-3 py-2 font-semibold">Status</th>
              <th className="hidden px-3 py-2 font-semibold md:table-cell">Ulasan</th>
              <th className="px-3 py-2">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => {
              const st = masteryOf(marks, v.hz);
              return (
                <tr key={v.hz} className="border-b border-hairline last:border-0">
                  <td className="px-3 py-2.5 align-top">
                    <div className="font-zh text-[18px] leading-tight">{v.hz}</div>
                    <div className="text-xs font-semibold text-accent-ink">{v.py}</div>
                    <div className="mt-0.5 text-xs text-ink-2 sm:hidden">{v.tr}</div>
                  </td>
                  <td className="hidden px-3 py-2.5 align-top text-pretty sm:table-cell">
                    {v.tr}
                    <button
                      type="button"
                      onClick={() => void go(v)}
                      className="press mt-1 flex max-w-full items-center gap-1 truncate rounded-sm text-left font-zh text-[13px] text-ink-2 hover:text-ink"
                      title={`Buka kalimat di "${v.title}"`}
                    >
                      <Play className="size-3 shrink-0" aria-hidden />
                      {v.s != null && <span className="num shrink-0 font-sans text-[11px]">{formatClock(v.s)}</span>}
                      <span className="truncate">{v.zh}</span>
                    </button>
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <span
                      className={cn(
                        'inline-block rounded-full px-2 py-0.5 text-xs font-semibold',
                        st === 'baru' && 'bg-bad-bg text-bad',
                        st === 'belajar' && 'bg-learn text-learn-ink',
                        st === 'hafal' && 'bg-subtle text-ink',
                      )}
                    >
                      {MASTERY.find((x) => x.id === st)?.label}
                    </span>
                  </td>
                  <td className="num hidden px-3 py-2.5 align-top text-xs text-ink-2 md:table-cell">
                    Kotak {v.box + 1}
                    {v.ok || v.bad ? <> · {v.ok ?? 0} ingat, {v.bad ?? 0} lupa</> : null}
                    <br />
                    {v.due <= t ? <span className="text-accent-ink">hari ini</span> : v.due}
                  </td>
                  <td className="px-2 py-1.5 text-right align-top whitespace-nowrap">
                    <Button variant="ghost" size="icon-sm" onClick={() => engine.speak(v.hz, 0.7)} aria-label={`Lafalkan ${v.hz}`}>
                      <Volume2 />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => void app.removeVocab(v.hz)} aria-label={`Hapus ${v.hz} dari Bank Kata`} className="hover:text-bad">
                      <Trash2 />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="px-4 py-8 text-center text-[13px] text-ink-2">Tidak ada kata yang cocok.</p>}
      </div>
    </>
  );
}

function Empty({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[420px] flex-col items-center py-10 text-center">
      <p className="text-[15px] font-semibold text-balance">{title}</p>
      <p className="mt-1 text-[13px] text-pretty text-ink-2">{text}</p>
      <div className="mt-4">{action}</div>
    </div>
  );
}

/**
 * Kartu hafalan: flip 3D (klik/Spasi). Setelah dibalik, geser kanan = Ingat,
 * geser kiri = Ulangi (HP); tombol dan tombol keyboard 1/2 tetap bekerja.
 */
function FlipCard({
  item: c,
  parts,
  mode,
  flip,
  onFlip,
  onGrade,
}: {
  item: VocabItem;
  parts: string[];
  mode: CardMode;
  flip: boolean;
  onFlip: () => void;
  onGrade: (ok: boolean) => void;
}) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number } | null>(null);
  const moved = useRef(false);
  const hint = flip && Math.abs(dx) > 40 ? (dx > 0 ? 'Ingat' : 'Ulangi') : null;

  return (
    <div
      className="flip mt-5 touch-pan-y select-none"
      onPointerDown={(e) => {
        start.current = { x: e.clientX };
        moved.current = false;
      }}
      onPointerMove={(e) => {
        const s0 = start.current;
        if (!s0 || !flip) return;
        const d = e.clientX - s0.x;
        if (Math.abs(d) > 8) moved.current = true;
        setDx(d);
      }}
      onPointerUp={() => {
        start.current = null;
        if (flip && Math.abs(dx) > 90) onGrade(dx > 0);
        setDx(0);
      }}
      onPointerCancel={() => {
        start.current = null;
        setDx(0);
      }}
      style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 30}deg)` : undefined, transition: dx ? 'none' : 'transform 260ms var(--spring)' }}
    >
      <button
        type="button"
        onClick={(e) => {
          if (moved.current) return e.preventDefault();
          onFlip();
        }}
        className="block w-full rounded-xl text-center outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion"
        aria-label={flip ? `${c.hz}: ${c.py}, ${c.tr}. Klik untuk menyembunyikan jawaban` : `${mode === 'hz' ? c.hz : mode === 'tr' ? c.tr : 'Kartu suara'}. Klik untuk menampilkan jawaban`}
      >
        <div className="flip-inner" data-flipped={flip}>
          <div className="flip-face flip-front flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-xl border border-hairline bg-surface px-6 py-8">
            {mode === 'hz' && (
              <>
                <span className="font-zh text-[52px] leading-none font-semibold">{c.hz}</span>
                <Context parts={parts} hz={c.hz} />
              </>
            )}
            {mode === 'tr' && (
              <>
                <span className="text-[24px] leading-snug font-semibold text-balance">{c.tr || '—'}</span>
                {c.ztr && <span className="text-[14px] text-pretty text-ink-2">Dalam kalimat: {c.ztr}</span>}
                <span className="text-xs text-ink-2">Ingat hanzi dan pinyinnya.</span>
              </>
            )}
            {mode === 'audio' && (
              <>
                <span className="flex size-20 items-center justify-center rounded-full bg-subtle" aria-hidden>
                  <Volume2 className="size-8" />
                </span>
                <span className="text-xs text-ink-2">Dengarkan, lalu ingat artinya. Putar lagi dengan tombol Suara.</span>
              </>
            )}
            <span className="mt-2 text-xs text-ink-2">
              Klik kartu atau tekan <span className="kbd">Spasi</span> untuk membalik
            </span>
          </div>
          <div
            className={cn(
              'flip-face flip-back flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-xl border bg-surface px-6 py-8 transition-colors',
              hint === 'Ingat' ? 'border-ok' : hint === 'Ulangi' ? 'border-bad' : 'border-hairline',
            )}
          >
            <span className="font-zh text-[40px] leading-none font-semibold">{c.hz}</span>
            <span className="text-[18px] font-semibold text-accent-ink">{c.py}</span>
            <span className="text-[16px] text-pretty">{c.tr || '—'}</span>
            <Context parts={parts} hz={c.hz} />
            {c.ztr && <span className="text-[13px] text-pretty text-ink-2">{c.ztr}</span>}
            <span className={cn('mt-1 h-4 text-xs font-semibold', hint === 'Ingat' ? 'text-ok' : 'text-bad')} aria-hidden>
              {hint ?? ''}
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}

function Context({ parts, hz }: { parts: string[]; hz: string }) {
  return (
    <span className="font-zh text-[17px] leading-relaxed text-ink-2">
      {parts.map((p, k) => (
        <span key={k}>
          {p}
          {k < parts.length - 1 && <span className="rounded-sm bg-learn px-0.5 text-learn-ink">{hz}</span>}
        </span>
      ))}
    </span>
  );
}

/** Dikte kata: kata dibacakan, ketik pinyin atau hanzi; hasil menentukan Ingat/Ulangi (Enter untuk lanjut). */
function DictateCard({ item: c, parts, onGrade }: { item: VocabItem; parts: string[]; onGrade: (ok: boolean) => void }) {
  const strict = useSettings((s) => s.toneStrict);
  const [v, setV] = useState('');
  const [res, setRes] = useState<ReturnType<typeof checkWordAnswer> | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const submit = () => {
    if (res) return onGrade(res.ok);
    if (!v.trim()) return;
    setRes(checkWordAnswer(c, v, strict));
  };
  return (
    <div className="mt-5 rounded-xl border border-hairline bg-surface p-5">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => engine.speak(c.hz, 0.7)} aria-label="Putar kata lagi">
          <Volume2 />
        </Button>
        <input
          ref={input}
          value={v}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              e.stopPropagation();
              submit();
            }
          }}
          readOnly={!!res}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Jawaban dikte kata"
          placeholder={strict ? 'Pinyin bernada (mā / ma1) atau hanzi' : 'Pinyin atau hanzi'}
          className="h-12 min-w-0 flex-1 rounded-lg border border-hairline bg-ground px-4 text-[18px] outline-none focus:border-ink"
        />
      </div>
      {res && (
        <div className="mt-4 flex flex-col items-center gap-1 text-center" aria-live="polite">
          <span className={cn('text-[13px] font-semibold', res.ok ? 'text-ok' : 'text-bad')}>
            {res.ok ? (res.toneOff ? 'Benar, tapi nadanya belum tepat' : 'Benar') : 'Belum tepat'}
          </span>
          <span className="font-zh text-[40px] leading-none font-semibold">{c.hz}</span>
          <span className="text-[17px] font-semibold text-accent-ink">{c.py}</span>
          <span className="text-[15px] text-pretty">{c.tr || '—'}</span>
          <Context parts={parts} hz={c.hz} />
        </div>
      )}
      <div className="mt-4 flex justify-end gap-2">
        {res && !res.ok && (
          <Button variant="ghost" onClick={() => onGrade(true)} title="Jawabanmu sebenarnya benar (mis. sinonim)">
            Anggap benar
          </Button>
        )}
        <Button onClick={submit}>
          {res ? (res.ok ? 'Lanjut (Ingat)' : 'Lanjut (Ulangi)') : 'Cek'} <span className="kbd border-white/30 bg-transparent text-white/80">Enter</span>
        </Button>
      </div>
    </div>
  );
}
