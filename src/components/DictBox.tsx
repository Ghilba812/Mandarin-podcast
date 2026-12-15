import { useEffect, useState } from 'react';
import { shortDefs, type DictEntry } from '@/lib/cedict';
import { dictInfo, lookup } from '@/lib/dict';

/** Arti dari kamus CC-CEDICT lokal (bila dipasang). Tidak tampil bila kamus belum ada. */
export function DictBox({ hz }: { hz: string }) {
  const [res, setRes] = useState<{ exact: boolean; items: DictEntry[] } | null>(null);
  useEffect(() => {
    let live = true;
    void (async () => {
      if (!(await dictInfo())) return live && setRes(null);
      const r = await lookup(hz).catch(() => null);
      if (live) setRes(r);
    })();
    return () => {
      live = false;
    };
  }, [hz]);
  if (!res) return null;
  return (
    <div className="mt-3 rounded-md bg-subtle px-3 py-2 text-[13px]">
      <div className="mb-1 text-[11px] font-semibold text-ink-2">{res.exact ? 'Kamus CC-CEDICT (Inggris)' : 'Kamus: tidak ada sebagai satu kata · per karakter'}</div>
      {res.items.length ? (
        <ul className="grid gap-1">
          {res.items.slice(0, 4).map((e, k) => (
            <li key={k} className="text-pretty">
              {!res.exact && <span className="mr-1.5 font-zh font-semibold">{e.s}</span>}
              <span className="font-semibold text-accent-ink">{e.py}</span> {shortDefs(e).join('; ')}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-2">Tidak ditemukan.</p>
      )}
    </div>
  );
}
