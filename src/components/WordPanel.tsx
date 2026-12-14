import { engine } from '@/player/engine';
import { useApp } from '@/store/app';

/** Panel kata yang diklik: arti, Lafalkan, Simpan ke kosakata. */
export function WordPanel() {
  const picked = useApp((s) => s.picked);
  const saved = useApp((s) => !!picked && s.vocab.some((v) => v.hz === picked.word[0]));
  if (!picked) return null;
  const [hz, py, tr] = picked.word;
  return (
    <aside className="insp" role="dialog" aria-label={`Kata ${hz}`}>
      <div className="insp-h">
        <div>
          <div className="insp-hz">{hz}</div>
          <div className="insp-py">{py}</div>
        </div>
        <button className="btn sm" onClick={() => useApp.getState().pick(null)} aria-label="Tutup panel kata">
          ✕
        </button>
      </div>
      <div className="insp-tr">{tr || '—'}</div>
      <div className="insp-a">
        <button className="btn sm" onClick={() => engine.speak(hz, 0.7)}>
          🔊 Lafalkan
        </button>
        <button
          className={saved ? 'btn sm on' : 'btn sm amber'}
          onClick={() => void useApp.getState().toggleVocab(picked.word, picked.line)}
          title={saved ? 'Klik untuk menghapus dari kosakata' : undefined}
        >
          {saved ? '✓ Tersimpan' : '⭐ Simpan'}
        </button>
      </div>
      <div className="small">Dari kalimat #{picked.line + 1}</div>
    </aside>
  );
}
