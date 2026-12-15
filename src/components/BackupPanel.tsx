import { useEffect, useState } from 'react';
import { Download, FileUp, HardDrive, ShieldCheck } from 'lucide-react';
import { exportBackup, previewBackup } from '@/lib/db';
import { daysSince, needsBackup, type Backup, type Count, type RestoreMode, type RestorePlan } from '@/lib/backup';
import { today } from '@/lib/text';
import { useApp } from '@/store/app';
import { settingsSnapshot, useSettings } from '@/store/settings';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { Segmented } from './Segmented';

export function downloadJson(name: string, data: unknown) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Ekspor cadangan dan catat tanggalnya. */
export async function backupNow() {
  const b = await exportBackup(settingsSnapshot());
  downloadJson(`teh-sore-cadangan-${b.date}.json`, b);
  useSettings.getState().update({ lastBackup: b.date });
}

const mb = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : `${Math.max(0.1, n / 1024 ** 2).toFixed(1)} MB`);

/** Status penyimpanan browser: terpakai, kuota, dan apakah dilindungi dari pembersihan otomatis. */
function useStorage(open: boolean) {
  const [st, setSt] = useState<{ used: number; quota: number; persisted: boolean | null } | null>(null);
  const read = async () => {
    const s = navigator.storage;
    if (!s?.estimate) return setSt(null);
    const [{ usage = 0, quota = 0 }, persisted] = await Promise.all([s.estimate(), s.persisted ? s.persisted() : Promise.resolve(null)]);
    setSt({ used: usage, quota, persisted });
  };
  useEffect(() => {
    if (open) void read().catch(() => setSt(null));
  }, [open]);
  return { st, refresh: read };
}

/** Bagian bawah Pustaka: penyimpanan, pengingat cadangan, ekspor, pulihkan dengan pratinjau. */
export function BackupPanel({ open }: { open: boolean }) {
  const lastBackup = useSettings((s) => s.lastBackup);
  const hasOwn = useApp((s) => s.lessons.some((l) => !l.builtin) || s.vocab.length > 0);
  const { st, refresh } = useStorage(open);
  const [file, setFile] = useState<Backup | null>(null);
  const app = useApp.getState();
  const t = today();
  const age = daysSince(lastBackup, t);
  const remind = needsBackup(lastBackup, t, hasOwn);
  const full = st && st.quota > 0 && st.used / st.quota > 0.8;

  const pick = async (f: File | undefined) => {
    if (!f) return;
    try {
      setFile(app.readBackup(await f.text()));
    } catch (e) {
      app.notify((e as Error).message);
    }
  };

  const protect = async () => {
    const ok = await navigator.storage?.persist?.();
    app.notify(
      ok
        ? 'Penyimpanan dilindungi: browser tidak akan menghapusnya otomatis saat ruang menipis. Tetap buat cadangan berkala.'
        : 'Browser menolak permintaan ini (biasanya karena situs jarang dibuka atau belum di-bookmark/dipasang). Cadangan berkala tetap cara paling aman.',
    );
    await refresh();
  };

  return (
    <div className="border-t border-hairline px-5 py-4">
      {remind && (
        <div className="mb-3 rounded-lg bg-learn px-3 py-2.5 text-[13px] text-learn-ink">
          {age == null ? 'Belum pernah membuat cadangan.' : `Cadangan terakhir ${age} hari lalu.`} Data hanya ada di browser ini.
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant={remind ? 'default' : 'outline'} size="sm" onClick={() => void backupNow().catch((e) => app.notify((e as Error).message))}>
          <Download /> Ekspor cadangan
        </Button>
        <Button variant="outline" size="sm" asChild>
          <label>
            <FileUp /> Pulihkan cadangan
            <input
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                void pick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </Button>
      </div>
      <p className="mt-2 text-xs text-pretty text-ink-2">
        Cadangan berisi pelajaran, timestamp, progres, bank kata, status kata, riwayat belajar, dan pengaturan. File audio/video tidak ikut.
        {age != null && !remind && <> Terakhir: <span className="num">{lastBackup}</span>.</>}
      </p>

      {st && (
        <div className="mt-3 flex items-center gap-2 text-xs text-ink-2">
          <HardDrive className="size-3.5 shrink-0" aria-hidden />
          <span className={cn('num', full && 'text-bad')}>
            {mb(st.used)}
            {st.quota > 0 && ` dari ${mb(st.quota)}`}
          </span>
          <span aria-hidden>·</span>
          {st.persisted ? (
            <span className="flex items-center gap-1 text-ok">
              <ShieldCheck className="size-3.5" aria-hidden /> Dilindungi
            </span>
          ) : st.persisted === false ? (
            <button type="button" onClick={protect} className="press rounded-sm font-semibold text-ink underline underline-offset-2">
              Lindungi dari pembersihan otomatis
            </button>
          ) : null}
        </div>
      )}

      {file && <RestoreDialog backup={file} onClose={() => setFile(null)} />}
    </div>
  );
}

function RestoreDialog({ backup, onClose }: { backup: Backup; onClose: () => void }) {
  const [mode, setMode] = useState<RestoreMode>('merge');
  const [plan, setPlan] = useState<RestorePlan | null>(null);
  const [withSettings, setWithSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const app = useApp.getState();

  useEffect(() => {
    void previewBackup(backup, mode).then(setPlan).catch((e) => app.notify((e as Error).message));
  }, [backup, mode, app]);

  const run = async () => {
    setBusy(true);
    try {
      app.notify(await app.restoreBackup(backup, mode, withSettings));
      onClose();
    } catch (e) {
      app.notify(`Pemulihan gagal, data tidak berubah. ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const removes = plan ? plan.lessons.removed + plan.vocab.removed + plan.progress.removed + plan.mastery.removed + plan.activity.removed : 0;

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-[16px] font-semibold">Pulihkan cadangan</DialogTitle>
          <DialogDescription className="text-[13px]">
            Cadangan tanggal <span className="num">{backup.date}</span>. Periksa dulu apa yang akan berubah.
          </DialogDescription>
        </DialogHeader>

        <Segmented
          label="Cara memulihkan"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'merge' as const, label: 'Gabungkan' },
            { value: 'replace' as const, label: 'Ganti semua' },
          ]}
          className="flex w-full [&>*]:flex-1"
        />
        <p className="text-xs text-pretty text-ink-2">
          {mode === 'merge'
            ? 'Data di cadangan menimpa data yang sama; data lain di browser ini tetap ada.'
            : 'Pelajaran, progres, kosakata, status kata, dan riwayat di browser ini diganti isi cadangan. File media tetap ada.'}
        </p>

        {plan && (
          <table className="w-full text-[13px]">
            <thead className="text-xs text-ink-2">
              <tr className="border-b border-hairline">
                <th className="py-1.5 text-left font-semibold">Data</th>
                <th className="py-1.5 text-right font-semibold">Baru</th>
                <th className="py-1.5 text-right font-semibold">Diperbarui</th>
                <th className="py-1.5 text-right font-semibold">Dilewati</th>
                {mode === 'replace' && <th className="py-1.5 text-right font-semibold">Dihapus</th>}
              </tr>
            </thead>
            <tbody>
              <Row label="Pelajaran" c={plan.lessons} replace={mode === 'replace'} />
              <Row label="Kosakata" c={plan.vocab} replace={mode === 'replace'} />
              <Row label="Progres" c={plan.progress} replace={mode === 'replace'} />
              <Row label="Status kata" c={plan.mastery} replace={mode === 'replace'} />
              <Row label="Riwayat (hari)" c={plan.activity} replace={mode === 'replace'} />
            </tbody>
          </table>
        )}

        {plan?.hasSettings && (
          <label className="flex items-center justify-between gap-3 text-[13px]">
            Pulihkan juga pengaturan
            <Switch checked={withSettings} onCheckedChange={setWithSettings} />
          </label>
        )}

        {mode === 'replace' && removes > 0 && (
          <div className="rounded-md bg-bad-bg px-3 py-2 text-[13px] text-bad">
            <span className="num font-semibold">{removes}</span> data di browser ini akan dihapus. Ekspor cadangan saat ini dulu bila ragu.
            <Button variant="outline" size="xs" className="mt-2 flex" onClick={() => void backupNow()}>
              <Download /> Ekspor cadangan saat ini
            </Button>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant={mode === 'replace' ? 'destructive' : 'default'} onClick={run} disabled={busy || !plan} className={mode === 'replace' ? 'border border-bad' : undefined}>
            {busy ? 'Memulihkan…' : mode === 'replace' ? 'Ganti semua' : 'Gabungkan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, c, replace }: { label: string; c: Count; replace: boolean }) {
  return (
    <tr className="border-b border-hairline last:border-0">
      <td className="py-1.5">{label}</td>
      <td className="num py-1.5 text-right">{c.added}</td>
      <td className="num py-1.5 text-right">{c.updated}</td>
      <td className={cn('num py-1.5 text-right', c.skipped && 'text-bad')}>{c.skipped}</td>
      {replace && <td className={cn('num py-1.5 text-right', c.removed && 'text-bad')}>{c.removed}</td>}
    </tr>
  );
}
