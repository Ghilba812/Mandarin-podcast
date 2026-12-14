import { useState } from 'react';
import { GEMINI_PROMPT } from '@/lib/prompt';
import { useApp } from '@/store/app';
import { Drawer } from './Drawer';

export function ImportPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [link, setLink] = useState('');
  const [text, setText] = useState('');
  const [merge, setMerge] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState('');

  const run = async (t = text) => {
    try {
      const m = await useApp.getState().importText(t, link, merge);
      setMsg({ ok: true, text: m });
      setText('');
      setLink('');
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(GEMINI_PROMPT);
      setCopied('Tersalin.');
    } catch {
      setCopied('Tidak bisa menyalin otomatis; pilih teksnya lalu Ctrl+C.');
    }
  };

  return (
    <Drawer open={open} title="Impor pelajaran" onClose={onClose}>
      <label className="small" htmlFor="impUrl">
        Link YouTube (opsional, menimpa link di JSON)
      </label>
      <input
        id="impUrl"
        className="field"
        type="url"
        inputMode="url"
        value={link}
        onChange={(e) => setLink(e.target.value)}
        placeholder="https://www.youtube.com/watch?v=…"
      />
      <textarea
        id="impText"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder='{"v":1,"title":"…","source":{"type":"youtube","url":"…"},"lines":[…]}'
        aria-label="JSON pelajaran"
      />
      <div className="row2">
        <button className="btn amber" onClick={() => run()}>
          Impor
        </button>
        <label className="btn filebtn">
          Pilih file .json
          <input
            type="file"
            accept=".json,application/json,text/plain"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) await run(await f.text());
            }}
          />
        </label>
        <label className="small" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input type="checkbox" checked={merge} onChange={(e) => setMerge(e.target.checked)} />
          Gabung jika judul sama
        </label>
      </div>
      {msg && <div className={msg.ok ? 'okm' : 'err'}>{msg.text}</div>}
      <hr className="hr" />
      <h3>Prompt untuk Gemini</h3>
      <p className="small">Salin, lalu tempel transkrip di baris terakhir. Link boleh dikosongkan dan diisi di kolom atas.</p>
      <textarea readOnly value={GEMINI_PROMPT} style={{ minHeight: 180 }} aria-label="Prompt Gemini" />
      <div className="row2">
        <button className="btn" onClick={copy}>
          Salin prompt
        </button>
        <span className="small">{copied}</span>
      </div>
    </Drawer>
  );
}
