import { useState } from 'react';
import { exportBackup } from '@/lib/db';
import { useApp } from '@/store/app';
import { Drawer } from './Drawer';

const TYPE = { youtube: 'YouTube', file: 'File', tts: 'TTS' } as const;

export function LibraryPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lessons = useApp((s) => s.lessons);
  const current = useApp((s) => s.lesson?.id);
  const [armed, setArmed] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const download = async () => {
    const b = await exportBackup();
    const blob = new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `teh-sore-cadangan-${b.date}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const restore = async (f: File | undefined) => {
    if (!f) return;
    try {
      setMsg({ ok: true, text: await useApp.getState().restoreBackup(await f.text()) });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  return (
    <Drawer open={open} title="Pustaka" onClose={onClose}>
      {lessons.map((l) => (
        <div
          key={l.id}
          className={l.id === current ? 'lesson cur' : 'lesson'}
          onClick={async () => {
            onClose();
            await useApp.getState().openLesson(l.id);
          }}
        >
          <div>
            <div className="n">{l.title}</div>
            <div className="m">
              {TYPE[l.source.type]} · {l.lines.length} kalimat{l.level ? ` · ${l.level}` : ''}
              {l.builtin ? ' · bawaan' : ''}
            </div>
          </div>
          {!l.builtin && (
            <button
              className={armed === l.id ? 'del arm' : 'del'}
              onClick={async (e) => {
                e.stopPropagation();
                if (armed !== l.id) {
                  setArmed(l.id);
                  setTimeout(() => setArmed((a) => (a === l.id ? null : a)), 3000);
                  return;
                }
                await useApp.getState().removeLesson(l.id);
                setArmed(null);
              }}
            >
              {armed === l.id ? 'Yakin hapus?' : 'Hapus'}
            </button>
          )}
        </div>
      ))}
      <hr className="hr" />
      <div className="row2">
        <button className="btn" onClick={download}>
          Ekspor cadangan
        </button>
        <label className="btn filebtn">
          Impor cadangan
          <input type="file" accept=".json,application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
        </label>
      </div>
      <p className="small">Data tersimpan di browser ini saja. Ekspor cadangan sesekali; file audio/video tidak ikut dicadangkan.</p>
      {msg && <div className={msg.ok ? 'okm' : 'err'}>{msg.text}</div>}
    </Drawer>
  );
}
