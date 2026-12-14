import { useEffect, useState } from 'react';
import { Check, Copy, FileUp, Link2, Upload } from 'lucide-react';
import { GEMINI_PROMPT } from '@/lib/prompt';
import { youtubeId } from '@/lib/text';
import { useApp, type ImportTab } from '@/store/app';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const field =
  'w-full rounded-md border border-hairline bg-surface px-3 text-[13px] outline-none placeholder:text-ink-2/80 focus:border-ink';

/** Impor: JSON pelajaran (atau cadangan), link YouTube, atau file audio/video lokal. */
export function ImportDialog() {
  const open = useApp((s) => s.panel === 'import');
  const tab = useApp((s) => s.importTab);
  const title = useApp((s) => s.lesson?.title);
  const app = useApp.getState();
  const close = () => app.openPanel(null);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[640px]">
        <DialogHeader className="border-b border-hairline px-6 pt-5 pb-4">
          <DialogTitle className="text-[16px] font-semibold">Impor</DialogTitle>
          <DialogDescription className="text-[13px]">Semua tersimpan di browser ini saja.</DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(v) => app.openPanel('import', v as ImportTab)} className="flex min-h-0 flex-1 flex-col gap-0">
          <div className="px-6 pt-4">
            <TabsList>
              <TabsTrigger value="json" className="px-3">
                JSON pelajaran
              </TabsTrigger>
              <TabsTrigger value="youtube" className="px-3">
                Link YouTube
              </TabsTrigger>
              <TabsTrigger value="file" className="px-3">
                File lokal
              </TabsTrigger>
            </TabsList>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6">
            <TabsContent value="json">
              <JsonTab onDone={close} />
            </TabsContent>
            <TabsContent value="youtube">
              <YouTubeTab title={title} onDone={close} />
            </TabsContent>
            <TabsContent value="file">
              <FileTab title={title} onDone={close} />
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function JsonTab({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [merge, setMerge] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const app = useApp.getState();

  const submit = async () => {
    if (!text.trim()) return setError('Tempel JSON dari Gemini atau pilih file .json dulu.');
    setBusy(true);
    setError('');
    try {
      app.notify(await app.importText(text, link, merge));
      setText('');
      setLink('');
      onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <ol className="grid gap-1.5 text-[13px] text-pretty text-ink-2">
        <li>
          <b className="font-semibold text-ink">1.</b> Salin prompt, tempel ke Gemini bersama transkrip Mandarin.
        </li>
        <li>
          <b className="font-semibold text-ink">2.</b> Tempel JSON jawabannya di bawah (teks di sekitarnya tidak apa-apa).
        </li>
      </ol>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={async () => {
          await navigator.clipboard.writeText(GEMINI_PROMPT);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? 'Prompt tersalin' : 'Salin prompt Gemini'}
      </Button>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold">JSON</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          spellCheck={false}
          placeholder={'{ "title": "…", "lines": [ … ] }'}
          className={field + ' min-h-40 resize-y py-2 font-mono text-[12px] leading-relaxed'}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <label>
            <FileUp /> Pilih file .json
            <input type="file" accept=".json,.txt,application/json" hidden onChange={async (e) => setText(await e.target.files?.[0]?.text() ?? '')} />
          </label>
        </Button>
        <span className="text-xs text-ink-2">File cadangan juga bisa dipulihkan dari sini.</span>
      </div>

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold">Link YouTube (opsional)</span>
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className={field + ' h-10'} />
      </label>
      <label className="flex items-center justify-between gap-3 text-[13px]">
        <span>
          Gabungkan ke pelajaran berjudul sama
          <span className="block text-xs text-ink-2">Untuk transkrip panjang yang dikirim Gemini per bagian.</span>
        </span>
        <Switch checked={merge} onCheckedChange={setMerge} />
      </label>

      {error && (
        <p role="alert" className="rounded-md bg-[#fdeceb] px-3 py-2 text-[13px] whitespace-pre-line text-bad">
          {error}
        </p>
      )}
      <Button onClick={submit} disabled={busy} className="self-end">
        {busy ? 'Mengimpor…' : 'Impor pelajaran'}
      </Button>
    </div>
  );
}

function YouTubeTab({ title, onDone }: { title?: string; onDone: () => void }) {
  const current = useApp((s) => s.ytUrl);
  const [url, setUrl] = useState(current);
  const [error, setError] = useState('');
  useEffect(() => setUrl(current), [current]);
  const ok = !!youtubeId(url);

  const submit = async () => {
    const err = await useApp.getState().loadYouTube(url);
    if (err) return setError(err);
    useApp.getState().notify('Video YouTube dipasang.');
    onDone();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-pretty text-ink-2">
        Pasang video YouTube sebagai sumber suara untuk <b className="font-semibold text-ink">{title ?? 'pelajaran ini'}</b>. Timestamp
        pelajaran harus cocok dengan video.
      </p>
      <label className="grid gap-1.5">
        <span className="text-xs font-semibold">Link YouTube</span>
        <input
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="https://www.youtube.com/watch?v=…"
          className={field + ' h-10'}
          autoFocus
        />
      </label>
      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}
      <Button onClick={submit} disabled={!ok} className="self-end">
        <Link2 /> Pasang video
      </Button>
    </div>
  );
}

function FileTab({ title, onDone }: { title?: string; onDone: () => void }) {
  const [drag, setDrag] = useState(false);
  const app = useApp.getState();
  const take = async (f: File | undefined) => {
    if (!f) return;
    if (!/^(audio|video)\//.test(f.type)) return app.notify('Pilih file audio atau video (mp3, m4a, mp4, webm…).');
    await app.setMedia(f);
    app.notify(`File dipasang: ${f.name}`);
    onDone();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-pretty text-ink-2">
        File audio/video untuk <b className="font-semibold text-ink">{title ?? 'pelajaran ini'}</b> disimpan di browser, cukup sekali.
      </p>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void take(e.dataTransfer.files[0]);
        }}
        className={
          'flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition-colors ' +
          (drag ? 'border-vermilion bg-[#fdeceb]' : 'border-hairline bg-subtle hover:border-ink-2')
        }
      >
        <Upload className="size-5 text-ink-2" aria-hidden />
        <span className="text-[13px] font-semibold">Tarik file ke sini atau klik untuk memilih</span>
        <span className="text-xs text-ink-2">mp3, m4a, wav, mp4, webm</span>
        <input type="file" accept="audio/*,video/*" className="sr-only" onChange={(e) => void take(e.target.files?.[0])} />
      </label>
    </div>
  );
}
