import { useState } from 'react';
import { studyDeck, toCsv, type VocabItem } from '@/lib/vocab';
import { formatClock, today } from '@/lib/text';
import { engine } from '@/player/engine';
import { useApp } from '@/store/app';
import { Drawer } from './Drawer';

type Tab = 'list' | 'cards';

/** Bank kata: daftar, flashcard (Leitner), ekspor CSV. */
export function VocabPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const vocab = useApp((s) => s.vocab);
  const [tab, setTab] = useState<Tab>('list');
  const [deck, setDeck] = useState<{ hz: string[]; due: boolean }>({ hz: [], due: false });

  const startCards = () => {
    const d = studyDeck(useApp.getState().vocab, today());
    setDeck({ hz: d.cards.map((v) => v.hz), due: d.due });
    setTab('cards');
  };

  const exportCsv = () => {
    if (!vocab.length) return useApp.getState().notify('Belum ada kosakata untuk diekspor.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(vocab)], { type: 'text/csv;charset=utf-8' }));
    a.download = `teh-sore-kosakata-${today()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  return (
    <Drawer open={open} title={`📚 Kosakata (${vocab.length})`} onClose={onClose}>
      <div className="row2 tabs-row">
        <button className="btn sm" aria-pressed={tab === 'list'} onClick={() => setTab('list')}>
          Daftar kata
        </button>
        <button className="btn sm" aria-pressed={tab === 'cards'} onClick={startCards}>
          Flashcard
        </button>
        <button className="btn sm push" onClick={exportCsv}>
          ⬇ Ekspor CSV
        </button>
      </div>
      {tab === 'list' ? <List vocab={vocab} onClose={onClose} /> : <Cards deck={deck} />}
    </Drawer>
  );
}

function List({ vocab, onClose }: { vocab: VocabItem[]; onClose: () => void }) {
  if (!vocab.length)
    return (
      <p className="empty">
        Belum ada kosakata. Klik kata Mandarin di transkrip, lalu tekan <b>⭐ Simpan</b>.
      </p>
    );
  const t = today();
  const go = async (v: VocabItem) => {
    onClose();
    const app = useApp.getState();
    if (app.lesson?.id !== v.lesson) {
      if (!app.lessons.some((l) => l.id === v.lesson)) return app.notify('Pelajaran asal kata ini sudah dihapus.');
      await app.openLesson(v.lesson);
    }
    engine.playLine(v.line);
  };
  return (
    <div>
      {vocab.map((v) => (
        <div className="vitem" key={v.hz}>
          <div className="vmain">
            <div>
              <span className="vhz">{v.hz}</span> <span className="vpy">{v.py}</span>
            </div>
            <div className="small">{v.tr}</div>
            <button className="vsrc" onClick={() => void go(v)} title={`Buka kalimat di "${v.title}"`}>
              {v.s != null ? `▶ ${formatClock(v.s)} · ` : '▶ '}
              {v.zh}
            </button>
            <div className="small">
              Kotak {v.box + 1} · {v.due <= t ? 'jatuh tempo' : `ulang ${v.due}`}
            </div>
          </div>
          <div className="vact">
            <button className="btn sm" onClick={() => engine.speak(v.hz, 0.7)} aria-label={`Lafalkan ${v.hz}`}>
              🔊
            </button>
            <button className="btn sm danger" onClick={() => void useApp.getState().removeVocab(v.hz)} aria-label={`Hapus ${v.hz}`}>
              🗑
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Cards({ deck }: { deck: { hz: string[]; due: boolean } }) {
  const vocab = useApp((s) => s.vocab);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [done, setDone] = useState(0);
  const cards = deck.hz.map((hz) => vocab.find((v) => v.hz === hz)).filter((v): v is VocabItem => !!v);

  if (!cards.length) return <p className="empty">Simpan beberapa kata dulu untuk latihan flashcard.</p>;
  const k = ((i % cards.length) + cards.length) % cards.length;
  const c = cards[k];
  const go = (d: number) => {
    setI(k + d);
    setFlip(false);
  };
  const grade = async (ok: boolean) => {
    await useApp.getState().reviewVocab(c.hz, ok);
    setDone((n) => n + 1);
    go(1);
  };

  return (
    <div>
      <div className="small center">
        Kartu {k + 1} / {cards.length}
        {deck.due ? ' · jatuh tempo hari ini' : ' · tidak ada yang jatuh tempo, latihan bebas'}
        {done ? ` · dinilai ${done}` : ''}
      </div>
      <button className="fcard" onClick={() => setFlip((f) => !f)} aria-label="Balik kartu">
        <span className="fc-hz">{c.hz}</span>
        {flip ? (
          <>
            <span className="fc-py">{c.py}</span>
            <span className="fc-tr">{c.tr}</span>
            <span className="fc-zh">{c.zh}</span>
            {c.ztr && <span className="small">{c.ztr}</span>}
          </>
        ) : (
          <span className="small">(Klik kartu untuk membalik)</span>
        )}
      </button>
      <div className="row2 center">
        <button className="btn sm" onClick={() => go(-1)}>
          ← Sebelumnya
        </button>
        <button className="btn sm" onClick={() => engine.speak(c.hz, 0.7)}>
          🔊 Suara
        </button>
        <button className="btn sm amber" onClick={() => go(1)}>
          Berikutnya →
        </button>
      </div>
      {flip && (
        <div className="row2 center">
          <button className="btn sm danger" onClick={() => void grade(false)} title="Ulang besok">
            Lupa
          </button>
          <button className="btn sm on" onClick={() => void grade(true)} title="Naik satu kotak (1/3/7/14/30 hari)">
            Ingat
          </button>
        </div>
      )}
    </div>
  );
}
