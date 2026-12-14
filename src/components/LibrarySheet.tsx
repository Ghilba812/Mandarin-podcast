import { useEffect, useState } from 'react';
import { Download, FileUp, Plus, Trash2 } from 'lucide-react';
import type { Lesson, Progress as Prog } from '@/lib/types';
import { allProgress, exportBackup } from '@/lib/db';
import { completion, masteredCount, pct } from '@/lib/stats';
import { toStored } from '@/lib/lesson/parse';
import { useApp } from '@/store/app';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

const TYPE = { youtube: 'YouTube', file: 'Lokal', tts: 'TTS' } as const;

function download(name: string, data: unknown) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const slug = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'pelajaran';

/** Pustaka: semua pelajaran di IndexedDB + progres, ekspor, hapus, cadangan. */
export function LibrarySheet() {
  const open = useApp((s) => s.panel === 'library');
  const lessons = useApp((s) => s.lessons);
  const current = useApp((s) => s.lesson?.id);
  const curProgress = useApp((s) => s.progress);
  const [progress, setProgress] = useState<Record<string, Prog>>({});
  const [del, setDel] = useState<Lesson | null>(null);
  const app = useApp.getState();

  useEffect(() => {
    if (open) void allProgress().then(setProgress).catch(() => {});
  }, [open]);

  const mine = lessons.filter((l) => !l.builtin);
  const builtin = lessons.filter((l) => l.builtin);
  const close = () => app.openPanel(null);

  const restore = async (f: File | undefined) => {
    if (!f) return;
    try {
      app.notify(await app.restoreBackup(await f.text()));
    } catch (e) {
      app.notify((e as Error).message);
    }
  };

  const row = (l: Lesson) => {
    const p = l.id === current ? curProgress : progress[l.id];
    const done = completion(p, l.lines.length);
    const m = masteredCount(p?.sc, l.lines.length);
    return (
      <li key={l.id} className={cn('group rounded-lg border', l.id === current ? 'border-ink/20 bg-surface' : 'border-hairline bg-surface')}>
        <div className="flex items-start gap-2 p-3">
          <button
            type="button"
            className="press min-w-0 flex-1 text-left outline-none focus-visible:outline-2 focus-visible:outline-vermilion"
            onClick={async () => {
              close();
              await app.openLesson(l.id);
            }}
          >
            <span className="line-clamp-2 text-[14px] font-semibold text-balance">{l.title}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
              <span className="rounded-full bg-subtle px-2 py-0.5 font-semibold text-ink">{TYPE[l.source.type]}</span>
              <span className="num">{l.lines.length} kalimat</span>
              {l.level && <span>{l.level}</span>}
              {l.id === current && <span className="font-semibold text-vermilion">Sedang dibuka</span>}
            </span>
            <span className="mt-3 flex items-center gap-3">
              <Progress value={done * 100} className="h-1 flex-1" aria-label={`Progres ${pct(done)}`} />
              <span className="num w-10 text-right text-xs text-ink-2">{pct(done)}</span>
            </span>
            {m > 0 && <span className="num mt-1 block text-xs text-ok">{m} kalimat dikuasai di Tulis</span>}
          </button>
          <div className="flex flex-col gap-1">
            <Button variant="ghost" size="icon-sm" aria-label={`Unduh JSON ${l.title}`} title="Unduh JSON" onClick={() => download(`${slug(l.title)}.json`, toStored(l))}>
              <Download />
            </Button>
            {!l.builtin && (
              <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${l.title}`} title="Hapus" onClick={() => setDel(l)} className="hover:text-bad">
                <Trash2 />
              </Button>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <>
      <Sheet open={open} onOpenChange={(v) => !v && close()}>
        <SheetContent side="left" className="w-[min(440px,100%)] gap-0 bg-ground p-0 sm:max-w-[440px]">
          <SheetHeader className="border-b border-hairline px-5 py-4">
            <SheetTitle className="text-[16px] font-semibold">Pustaka</SheetTitle>
            <SheetDescription className="text-[13px]">Semua pelajaran tersimpan di browser ini.</SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            <h3 className="mb-2 text-xs font-semibold text-ink-2">Pelajaran saya</h3>
            {mine.length ? (
              <ul className="flex flex-col gap-2">{mine.map(row)}</ul>
            ) : (
              <div className="rounded-lg border border-dashed border-hairline px-4 py-6 text-center">
                <p className="text-[13px] text-pretty text-ink-2">
                  Belum ada pelajaran sendiri. Ubah transkrip jadi JSON dengan prompt Gemini, lalu impor di sini.
                </p>
                <Button size="sm" className="mt-3" onClick={() => app.openPanel('import', 'json')}>
                  <Plus /> Impor pelajaran
                </Button>
              </div>
            )}

            <h3 className="mt-6 mb-2 text-xs font-semibold text-ink-2">Bawaan</h3>
            <ul className="flex flex-col gap-2">{builtin.map(row)}</ul>
          </div>

          <div className="border-t border-hairline px-5 py-4">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={async () => {
                const b = await exportBackup();
                download(`teh-sore-cadangan-${b.date}.json`, b);
              }}>
                <Download /> Ekspor cadangan
              </Button>
              <Button variant="outline" size="sm" asChild>
                <label>
                  <FileUp /> Pulihkan cadangan
                  <input type="file" accept=".json,application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
                </label>
              </Button>
            </div>
            <p className="mt-2 text-xs text-pretty text-ink-2">
              Cadangan berisi pelajaran, progres, bank kata, dan status kata. File audio/video tidak ikut.
            </p>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!del} onOpenChange={(v) => !v && setDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus pelajaran ini?</AlertDialogTitle>
            <AlertDialogDescription>
              “{del?.title}” beserta progres dan file medianya dihapus dari browser ini. Kata di Bank Kata tetap ada. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-vermilion text-white hover:bg-[var(--accent-press)]"
              onClick={async () => {
                if (del) await app.removeLesson(del.id);
                setDel(null);
              }}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
