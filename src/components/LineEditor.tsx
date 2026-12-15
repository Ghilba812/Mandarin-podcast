import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Combine, Plus, Trash2 } from 'lucide-react';
import { checkDraft, fromDraft, mergeWords, splitChars, toDraft, type LineDraft } from '@/lib/lesson/edit';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const field =
  'w-full rounded-md border border-hairline bg-surface px-3 text-[14px] outline-none focus:border-ink placeholder:text-ink-2/70';

/**
 * Sunting satu kalimat: hanzi, pinyin, terjemahan, catatan, dan pecahan kata.
 * Disimpan per kalimat; toast menawarkan Urungkan. Pecahan yang tidak cocok tetap boleh disimpan
 * (kalimat ditandai dan arti per kata tidak tampil), sama seperti saat impor.
 */
export function LineEditor() {
  const lesson = useApp((s) => s.lesson);
  const start = useApp((s) => s.editIndex);
  const [i, setI] = useState(start);
  const line = lesson?.lines[i];
  const [d, setD] = useState<LineDraft | null>(() => (line ? toDraft(line) : null));
  const [busy, setBusy] = useState(false);
  const app = useApp.getState();
  const check = useMemo(() => (d ? checkDraft(d) : null), [d]);

  if (!lesson || !line || !d || !check) return null;
  const n = lesson.lines.length;
  const dirty = JSON.stringify(toDraft(line)) !== JSON.stringify(d);
  const set = (patch: Partial<LineDraft>) => setD({ ...d, ...patch });
  const setW = (k: number, j: 0 | 1 | 2, v: string) => set({ w: d.w.map((x, m) => (m === k ? (x.map((y, q) => (q === j ? v : y)) as LineDraft['w'][number]) : x)) });

  const go = (to: number) => {
    const l = lesson.lines[to];
    if (!l) return;
    setI(to);
    setD(toDraft(l));
  };
  const save = async (then?: number) => {
    setBusy(true);
    try {
      const err = await app.editLine(i, fromDraft(line, d));
      if (err) return app.notify(err);
      if (then != null) go(then);
      else app.openPanel(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && app.openPanel(null)}>
      <DialogContent className="flex max-h-[min(92dvh,900px)] flex-col gap-3 sm:max-w-[720px]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-3 text-[16px] font-semibold">
            <span>
              Edit kalimat <span className="num text-ink-2">#{i + 1}</span>
            </span>
          </DialogTitle>
          <DialogDescription className="text-[13px] text-pretty">
            Perbaiki isi buatan AI. Disimpan hanya di browser ini; bisa diurungkan dari pemberitahuan setelah menyimpan.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          <div className="grid gap-3">
            <label className="grid gap-1">
              <span className="text-xs font-semibold">Hanzi</span>
              <input value={d.zh} onChange={(e) => set({ zh: e.target.value })} className={field + ' h-11 font-zh text-[18px]'} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs font-semibold">Pinyin kalimat</span>
              <input value={d.py} onChange={(e) => set({ py: e.target.value })} className={field + ' h-10'} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs font-semibold">Terjemahan</span>
              <textarea value={d.tr} onChange={(e) => set({ tr: e.target.value })} rows={2} className={field + ' resize-y py-2'} />
            </label>
            <label className="grid gap-1">
              <span className="text-xs font-semibold">Catatan (opsional)</span>
              <input value={d.note} onChange={(e) => set({ note: e.target.value })} className={field + ' h-10'} />
            </label>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">Pecahan kata</span>
                <span className="flex gap-1">
                  <Button variant="ghost" size="xs" onClick={() => set({ w: splitChars(d.zh) })} title="Ganti pecahan dengan satu karakter per kata">
                    Per karakter
                  </Button>
                  <Button variant="ghost" size="xs" onClick={() => set({ w: [...d.w, ['', '', '']] })}>
                    <Plus /> Kata
                  </Button>
                </span>
              </div>
              <ol className="grid gap-1.5">
                {d.w.map((x, k) => (
                  <li key={k} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] items-center gap-1.5">
                    <input aria-label={`Hanzi kata ${k + 1}`} value={x[0]} onChange={(e) => setW(k, 0, e.target.value)} className={field + ' h-9 font-zh text-[16px]'} />
                    <input aria-label={`Pinyin kata ${k + 1}`} value={x[1]} onChange={(e) => setW(k, 1, e.target.value)} placeholder="pinyin" className={field + ' h-9 text-[13px]'} />
                    <input aria-label={`Arti kata ${k + 1}`} value={x[2]} onChange={(e) => setW(k, 2, e.target.value)} placeholder="arti" className={field + ' h-9 text-[13px]'} />
                    <span className="flex">
                      <Button variant="ghost" size="icon-sm" aria-label={`Gabung kata ${k + 1} dengan berikutnya`} title="Gabung dengan kata berikutnya" disabled={k >= d.w.length - 1} onClick={() => set({ w: mergeWords(d.w, k) })}>
                        <Combine />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Hapus kata ${k + 1}`} title="Hapus kata" onClick={() => set({ w: d.w.filter((_, m) => m !== k) })}>
                        <Trash2 />
                      </Button>
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {check.issues.length > 0 ? (
              <ul className="grid gap-1 text-[13px]">
                {check.issues.map((t, k) => (
                  <li key={k} className={cn('rounded-md px-3 py-1.5', check.blocking ? 'bg-bad-bg text-bad' : 'bg-learn text-learn-ink')}>
                    {t}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-ok">Pecahan kata cocok dengan kalimat.</p>
            )}
          </div>
        </div>

        <DialogFooter className="items-center gap-2 sm:justify-between">
          <span className="flex gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Kalimat sebelumnya" disabled={i <= 0 || busy} onClick={() => (dirty ? void save(i - 1) : go(i - 1))} title={dirty ? 'Simpan lalu ke kalimat sebelumnya' : 'Kalimat sebelumnya'}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Kalimat berikutnya" disabled={i >= n - 1 || busy} onClick={() => (dirty ? void save(i + 1) : go(i + 1))} title={dirty ? 'Simpan lalu ke kalimat berikutnya' : 'Kalimat berikutnya'}>
              <ArrowDown />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => engine.speak(d.zh)}>
              Dengar
            </Button>
          </span>
          <span className="flex gap-2">
            <Button variant="ghost" onClick={() => app.openPanel(null)}>
              {dirty ? 'Buang' : 'Tutup'}
            </Button>
            <Button onClick={() => void save()} disabled={!dirty || busy || check.blocking || lesson.builtin}>
              {lesson.builtin ? 'Pelajaran bawaan' : 'Simpan'}
            </Button>
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
