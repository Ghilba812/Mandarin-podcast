import { useSettings } from '@/store/settings';
import type { AnswerType } from '@/lib/types';

export function SettingsPanel() {
  const s = useSettings();
  const u = s.update;
  return (
    <details className="set">
      <summary>Pengaturan</summary>
      <div className="sg">
        <label>
          Kecepatan
          <select value={s.rate} onChange={(e) => u({ rate: Number(e.target.value) })}>
            {[0.5, 0.75, 1, 1.25].map((r) => (
              <option key={r} value={r}>
                {r}×
              </option>
            ))}
          </select>
        </label>
        <label>
          Ulang tiap kalimat
          <select value={s.rep} onChange={(e) => u({ rep: Number(e.target.value) })}>
            {[1, 2, 3].map((r) => (
              <option key={r} value={r}>
                {r}×
              </option>
            ))}
          </select>
        </label>
        <label>
          Jeda antar kalimat
          <span>
            <input type="range" min={0} max={4} step={0.5} value={s.gap} onChange={(e) => u({ gap: Number(e.target.value) })} />{' '}
            <b>{s.gap}</b> dtk
          </span>
        </label>
        <Check label="Berhenti tiap kalimat" v={s.pauseEach} on={(v) => u({ pauseEach: v })} />
        <Check label="Lanjut ke pelajaran berikutnya" v={s.autoNext} on={(v) => u({ autoNext: v })} />
        <Check label="Bacakan terjemahan (suara mesin)" v={s.sayTr} on={(v) => u({ sayTr: v })} />
        <Check label="Tampilkan pinyin" v={s.showPy} on={(v) => u({ showPy: v })} />
        <Check label="Tampilkan terjemahan" v={s.showTr} on={(v) => u({ showTr: v })} />
        <label>
          Tulis: jawab dengan
          <select value={s.ansType} onChange={(e) => u({ ansType: e.target.value as AnswerType })}>
            <option value="py">Pinyin</option>
            <option value="hz">Hanzi</option>
          </select>
        </label>
        <label>
          Geser timestamp
          <span>
            <button className="b sm" onClick={() => u({ offset: Math.round((s.offset - 0.1) * 10) / 10 })}>
              −0.1
            </button>{' '}
            <b>{s.offset.toFixed(1)}</b>{' '}
            <button className="b sm" onClick={() => u({ offset: Math.round((s.offset + 0.1) * 10) / 10 })}>
              +0.1
            </button>
          </span>
        </label>
      </div>
      <p className="small">
        Spasi = putar/jeda · ← → = pindah kalimat · R = ulang kalimat. Di HP, video YouTube berhenti saat layar
        terkunci; file audio lebih andal untuk mendengar sambil jalan.
      </p>
    </details>
  );
}

function Check({ label, v, on }: { label: string; v: boolean; on: (v: boolean) => void }) {
  return (
    <label>
      {label}
      <input type="checkbox" checked={v} onChange={(e) => on(e.target.checked)} />
    </label>
  );
}
