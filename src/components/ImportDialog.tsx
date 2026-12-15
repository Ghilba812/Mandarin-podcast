import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Check, Copy, FileUp, Link2, Upload, Wand2 } from 'lucide-react';
import { GEMINI_PROMPT } from '@/lib/prompt';
import { formatClock, youtubeId } from '@/lib/text';
import { alignLines, parseSubtitle } from '@/lib/subtitle';
import { useApp, type ImportTab } from '@/store/app';
import type { ImportPreview } from '@/lib/lesson/preview';
import { detectScript, scriptWarning } from '@/lib/script';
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
                JSON
              </TabsTrigger>
              <TabsTrigger value="youtube" className="px-3">
                YouTube
              </TabsTrigger>
              <TabsTrigger value="file" className="px-3">
                File
              </TabsTrigger>
              <TabsTrigger value="sync" className="px-3">
                Sinkronkan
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
            <TabsContent value="sync">
              <SyncTab onDone={close} />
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
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const app = useApp.getState();

  // Teks berubah → pratinjau lama tidak berlaku.
  useEffect(() => setPreview(null), [text, link, merge]);

  const check = async () => {
    if (!text.trim()) return setError('Tempel JSON dari Gemini atau pilih file .json dulu.');
    setBusy(true);
    setError('');
    try {
      setPreview(await app.previewText(text, link, merge));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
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
        <span className="text-xs text-ink-2">File cadangan dipulihkan lewat Pustaka.</span>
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
        <p role="alert" className="rounded-md bg-bad-bg px-3 py-2 text-[13px] whitespace-pre-line text-bad">
          {error}
        </p>
      )}
      {preview ? (
        <div className="rounded-lg border border-hairline bg-surface p-4" aria-live="polite">
          <p className="text-xs font-semibold text-ink-2">Pratinjau · belum disimpan</p>
          <p className="mt-1 text-[15px] font-semibold text-balance">{preview.title}</p>
          <p className="num mt-1 text-[13px] text-ink-2">
            {preview.lines} kalimat · {preview.timed} bertimestamp
            {preview.mergeInto ? ` · digabung ke "${preview.mergeInto}"` : ' · pelajaran baru'}
          </p>
          {preview.warnings.length > 0 ? (
            <ul className="mt-3 grid gap-1.5 text-[13px] text-pretty">
              {preview.warnings.map((w, k) => (
                <li key={k} className="rounded-md bg-learn px-3 py-1.5 text-learn-ink">
                  {w}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[13px] text-ok">Tidak ada masalah format yang terdeteksi.</p>
          )}
          <p className="mt-3 text-xs text-pretty text-ink-2">
            Isi buatan AI belum diverifikasi: pinyin, pecahan kata, dan arti bisa keliru. Periksa sambil belajar; tidak ada yang diubah otomatis.
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Ubah
            </Button>
            <Button onClick={() => void submit()} disabled={busy}>
              {busy ? 'Menyimpan…' : preview.mergeInto ? 'Gabungkan' : 'Simpan ke Pustaka'}
            </Button>
          </div>
        </div>
      ) : (
        <Button onClick={() => void check()} disabled={busy} className="self-end">
          {busy ? 'Memeriksa…' : 'Periksa'}
        </Button>
      )}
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
      {/* Area seret-lepas; input file di dalamnya tetap bisa dipakai dengan keyboard. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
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
          (drag ? 'border-vermilion bg-bad-bg' : 'border-hairline bg-subtle hover:border-ink-2')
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

/** Sinkronkan dari subtitle: cocokkan kalimat pelajaran dengan SRT/VTT/transkrip YouTube. */
function SyncTab({ onDone }: { onDone: () => void }) {
  const lesson = useApp((s) => s.lesson);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const deferred = useDeferredValue(text);
  const app = useApp.getState();

  const cues = useMemo(() => parseSubtitle(deferred), [deferred]);
  const result = useMemo(() => (lesson && cues.length ? alignLines(lesson.lines, cues) : null), [lesson, cues]);
  const subScript = useMemo(() => (cues.length ? scriptWarning(detectScript(cues.map((c) => c.text).join(''))) : null), [cues]);
  if (!lesson) return null;

  const missing = result ? lesson.lines.map((l, i) => ({ l, i })).filter(({ i }) => !result.times[i]) : [];
  const firstHit = result?.times.find(Boolean);

  const apply = async () => {
    if (!result) return;
    setBusy(true);
    try {
      app.notify(await app.applySync(result.times));
      setText('');
      onDone();
    } catch (e) {
      app.notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-pretty text-ink-2">
        Cocokkan kalimat <b className="font-semibold text-ink">{lesson.title}</b> dengan subtitle bertimestamp. Hanya waktunya yang
        berubah; kalimat, pinyin, dan arti tetap.
      </p>
      <ol className="grid gap-1.5 text-[13px] text-pretty text-ink-2">
        <li>
          <b className="font-semibold text-ink">1.</b> Di YouTube, buka deskripsi video → <b className="font-semibold text-ink">Tampilkan transkrip</b>,
          pilih bahasa Mandarin, lalu blok dan salin semua teksnya. Atau siapkan file .srt / .vtt.
        </li>
        <li>
          <b className="font-semibold text-ink">2.</b> Tempel di bawah. Hasil pencocokan langsung terlihat sebelum dipasang.
        </li>
      </ol>

      {lesson.builtin && (
        <p className="rounded-md bg-subtle px-3 py-2 text-[13px] text-pretty text-ink-2">
          Pelajaran bawaan tidak bisa diubah. Buka pelajaran milikmu sendiri dulu lewat Pustaka.
        </p>
      )}

      <label className="grid gap-1.5">
        <span className="text-xs font-semibold">Subtitle</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          spellCheck={false}
          placeholder={'0:00\n大家好，欢迎收听…\n0:05\n…'}
          className={field + ' min-h-36 resize-y py-2 font-mono text-[12px] leading-relaxed'}
        />
      </label>
      <Button variant="outline" size="sm" className="self-start" asChild>
        <label>
          <FileUp /> Pilih file .srt / .vtt
          <input type="file" accept=".srt,.vtt,.txt,text/vtt" hidden onChange={async (e) => setText((await e.target.files?.[0]?.text()) ?? '')} />
        </label>
      </Button>

      {text.trim() && (
        <div className="rounded-lg border border-hairline bg-subtle px-4 py-3 text-[13px]" aria-live="polite">
          {!cues.length ? (
            <p className="text-bad">Tidak ada timestamp yang terbaca. Pastikan timestamp ikut tersalin (mis. 0:05 atau 00:00:05,000).</p>
          ) : (
            result && (
              <>
                <p>
                  <span className="num font-semibold">{cues.length}</span> potongan subtitle terbaca ·{' '}
                  <span className={'num font-semibold ' + (result.matched / lesson.lines.length >= 0.8 ? 'text-ok' : 'text-bad')}>
                    {result.matched} dari {lesson.lines.length}
                  </span>{' '}
                  kalimat cocok
                  <span className="num text-ink-2"> ({result.coverage}% huruf)</span>
                </p>
                {subScript && <p className="mt-1 text-learn-ink">Subtitle: {subScript}</p>}
                {firstHit && (
                  <p className="mt-1 text-ink-2">
                    Kalimat pertama yang cocok mulai di <span className="num text-ink">{formatClock(firstHit.s)}</span>.
                  </p>
                )}
                {missing.length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-ink-2">
                      {missing.length} kalimat tidak ketemu (timestamp lamanya dipertahankan)
                    </summary>
                    <ul className="mt-2 grid gap-1">
                      {missing.slice(0, 8).map(({ l, i }) => (
                        <li key={i} className="flex gap-2">
                          <span className="num w-8 shrink-0 text-ink-2">#{i + 1}</span>
                          <span className="font-zh truncate">{l.zh}</span>
                        </li>
                      ))}
                      {missing.length > 8 && <li className="text-ink-2">…dan {missing.length - 8} lainnya</li>}
                    </ul>
                  </details>
                )}
                {result.matched === 0 && (
                  <p className="mt-2 text-pretty text-bad">
                    Tidak ada kalimat yang cocok. Mungkin subtitle-nya bahasa lain atau aksara tradisional (pelajaran memakai aksara sederhana).
                  </p>
                )}
              </>
            )
          )}
        </div>
      )}

      <Button onClick={apply} disabled={busy || lesson.builtin || !result?.matched} className="self-end">
        <Wand2 />
        {busy ? 'Memasang…' : 'Pasang timestamp'}
      </Button>
    </div>
  );
}
