import { useEffect, useRef, useState } from 'react';
import { BookA, FileUp } from 'lucide-react';
import { dictInfo, installDict, readDictFile, removeDict, type DictInfo } from '@/lib/dict';
import { useApp } from '@/store/app';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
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

/** Pasang/hapus kamus CC-CEDICT dari file yang diunduh pengguna sendiri. */
export function DictPanel() {
  const [info, setInfo] = useState<DictInfo | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [ask, setAsk] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const notify = useApp((s) => s.notify);
  useEffect(() => void dictInfo().then(setInfo), []);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(0);
    try {
      const n = await installDict(await readDictFile(f), f.name, setBusy);
      setInfo(await dictInfo());
      notify(`Kamus dipasang: ${n.toLocaleString('id-ID')} entri.`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Kamus gagal dipasang.');
    } finally {
      setBusy(null);
      if (file.current) file.current.value = '';
    }
  };

  return (
    <section aria-label="Kamus" className="mt-6">
      <h3 className="mb-2 text-xs font-semibold text-ink-2">Kamus (opsional)</h3>
      <div className="rounded-lg border border-hairline bg-surface p-3 text-[13px]">
        <div className="flex items-start gap-3">
          <BookA className="mt-0.5 size-4 shrink-0 text-ink-2" />
          <div className="min-w-0 flex-1">
            {info ? (
              <p>
                CC-CEDICT terpasang · <span className="num">{info.count.toLocaleString('id-ID')}</span> entri · {info.date}
              </p>
            ) : (
              <p className="text-pretty text-ink-2">
                Tambahkan arti kamus di panel kata. Unduh sendiri file CC-CEDICT (cedict_1_0_ts_utf-8_mdbg.txt.gz) dari situs MDBG, lalu pilih di sini.
                Aplikasi tidak mengunduh apa pun.
              </p>
            )}
            <p className="mt-1 text-[11px] text-ink-2">Arti dalam bahasa Inggris · CC-CEDICT, lisensi CC BY-SA 4.0 · tidak ikut cadangan</p>
          </div>
        </div>
        {busy != null ? (
          <Progress value={busy * 100} className="mt-3 h-1" aria-label="Memasang kamus" />
        ) : (
          <div className="mt-3 flex justify-end gap-2">
            {info && (
              <Button variant="ghost" size="sm" onClick={() => setAsk(true)}>
                Hapus kamus
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => file.current?.click()}>
              <FileUp /> {info ? 'Ganti file' : 'Pilih file kamus'}
            </Button>
          </div>
        )}
        <input ref={file} type="file" accept=".u8,.txt,.gz" className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
      </div>

      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kamus?</AlertDialogTitle>
            <AlertDialogDescription>Hanya data kamus yang dihapus. Pelajaran, kosakata, dan progres tidak tersentuh. Kamus bisa dipasang lagi dari file.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                void removeDict().then(() => {
                  setInfo(null);
                  notify('Kamus dihapus.');
                })
              }
            >
              Hapus kamus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
