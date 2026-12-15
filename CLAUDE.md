# Teh Sore — pemutar transkrip Mandarin

Aplikasi web pribadi untuk belajar Mandarin dari video/podcast: video YouTube, file audio/video, atau suara mesin (TTS) diputar bersama transkrip yang tersinkron. Tiap kalimat punya hanzi, pinyin, arti per kata, dan terjemahan bahasa Indonesia. Pemilik: Ghib (pengguna tunggal, bahasa Indonesia, level Mandarin menengah-bawah).

## Perintah

```bash
npm run dev        # server dev di http://localhost:5173
npm test           # unit test (vitest)
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + build ke dist/
npm run deploy     # build + unggah ke Cloudflare Pages (perlu `npx wrangler login` sekali)
```

Selalu jalankan `npm run typecheck && npm test` sebelum menganggap perubahan selesai.

## Stack

Vite 8 · React 19 · TypeScript 7 (strict) · Tailwind v4 · shadcn/ui (Radix, di `src/components/ui/`) · lucide-react · zustand (state) · idb (IndexedDB) · zod (validasi impor) · vitest. Font di-host sendiri lewat @fontsource-variable: Plus Jakarta Sans (UI), Noto Serif SC (hanzi), JetBrains Mono (angka). Tanpa server: semua data di browser. Hosting: Cloudflare Pages (statis).

## Struktur

```
src/
  lib/                 logika murni, bebas React — taruh test di sebelahnya (*.test.ts)
    types.ts           Lesson, Line, Word, Progress, Mode
    text.ts            toSeconds, youtubeId, normalizePinyin/Hanzi, formatTime
    lesson/parse.ts    extractJson → normalizeLesson → finishLines; mergeLesson
    lesson/blocks.ts   buildBlocks: kartu per kalimat / per paragraf (field `group`)
    lesson/builtin.ts  5 episode bawaan (TTS), format ringkas
    subtitle.ts        baca SRT/VTT/transkrip YouTube + cocokkan kalimat ke subtitle (Sinkronkan)
    grade.ts           penilaian mode Tulis (LCS per karakter, dipetakan ke kata)
    mastery.ts         status kata Baru/Belajar/Hafal + mode pinyin
    stats.ts           progres, akurasi sesi, kalimat dikuasai
    vocab.ts           bank kata: VocabItem, Leitner 1/3/7/14/30, studyDeck, toCsv
    db.ts              IndexedDB: lessons, media (blob), progress, vocab, mastery; ekspor/impor cadangan
    tts.ts             Web Speech API
    prompt.ts          prompt Gemini (sinkronkan dengan docs/gemini-prompt.md)
  player/
    types.ts           MediaAdapter: play/pause/seek/time/setRate/destroy
    youtube.ts         adapter YouTube IFrame API
    media.ts           adapter <audio>/<video>
    sync.ts            locate() + isControlled() (murni, ada test)
    engine.ts          PlaybackEngine singleton: tick 100 ms, ulang/jeda/berhenti, loop TTS, lanjut pelajaran
  store/
    settings.ts        pengaturan (persist ke localStorage)
    app.ts             pustaka, pelajaran aktif, indeks, progres, sumber aktif (src/ytUrl), bank kata, toast
  components/          UI React (kontrak visual: DESIGN.md)
    AppBar             52 px: Pustaka, judul, progres · mode · pinyin 3 tingkat, Kosakata (badge), Impor
    Companion          kolom kanan 35% (drawer < 1024 px): MediaPanel + Inspector
    MediaPanel         viewport 16:9; memasang adapter ke engine (attach/detach); "Audio saja" = mount 1 px
    Inspector          Inspektur Kata: arti, kalimat asal, Lafalkan, status Baru/Belajar/Hafal, Simpan
    modes/             ReadView (Baca), ListenView (Dengar), WriteView (Tulis), LessonMeta
    Words, Tooltip     kata per ruby (data-m = status) / arti saat hover
    Dock               sumber, −5/Putar/+5, timeline, kecepatan, Loop Kalimat, Auto-Scroll
    LibrarySheet       Pustaka: progres, unduh JSON, hapus (AlertDialog), cadangan
    ImportDialog       JSON pelajaran, link YouTube, file lokal, Sinkronkan dari subtitle
    VocabDialog        Bank Kata: Ulasan Hari Ini (flashcard) + Semua Kosakata (cari, saring, CSV)
    Segmented, ui/     kontrol segmen (ToggleGroup) + primitif shadcn
  hooks/useShortcuts.ts  Spasi, ←/→, R, T, 1/2/3, S, Esc
docs/                  arsitektur, format JSON, prompt
samples/               contoh pelajaran JSON
```

## Aliran data

Transkrip (YouTube/podcast/audio) → Gemini dengan prompt baku → JSON pelajaran → Impor (`extractJson` → `normalizeLesson`, validasi zod) → IndexedDB → `openLesson` (`finishLines`, `src` = `source.type`) → MediaPanel membuat adapter sesuai `src` → `engine.attach` → engine menulis `index`/`playing` ke store → komponen merender.

Sumber suara bisa diganti per pelajaran lewat dock (`setSrc`): YouTube (`ytUrl`, disimpan di `source.url` untuk pelajaran milik sendiri), Audio Lokal (blob di store `media`), atau Suara AI (TTS). Engine memakai `getApp().src`, bukan `lesson.source.type`.

## Aturan penting

- **Format pelajaran** didefinisikan di `docs/lesson-format.md` dan `lib/lesson/parse.ts`. Kalau formatnya diubah, ubah keduanya, plus `lib/prompt.ts` dan `docs/gemini-prompt.md`.
- **Engine bukan React.** Logika waktu/pemutaran ada di `player/engine.ts` dan membaca store lewat `getState()`. Komponen tidak boleh mengatur pemutar langsung; selalu lewat `engine.*`.
- **`isControlled`** (`player/sync.ts`): bila mode Tulis, Loop, ulang > 1 atau jeda > 0 (hanya di Dengar), atau berhenti tiap kalimat (hanya di Baca), engine yang memutuskan pindah kalimat di `e`. Kalau tidak, indeks cukup mengikuti waktu video.
- **Penilaian pinyin** mengabaikan nada, spasi, dan tanda baca; ü = v. Mode ketat nada belum ada.
- **Tampilan mengikuti `DESIGN.md`** (token, tipografi, gerak). Referensi DuDu Reader di `docs/references/` sudah tidak dipakai; jangan kembali ke tata letaknya (video mini mengambang, toolbar penuh tombol).
- **Anti-slop** — dilarang: gradien ungu/indigo/cyan, banner hero ala pemasaran, teks yang sama diulang di setiap blok, emoji sebagai ikon, teks bercahaya (glow), animasi berdenyut, video mengambang yang menutupi teks, nama placeholder palsu. Ikon hanya lucide (stroke 1,5 px) dan hanya bila membantu. Angka pakai `.num` (mono, tabular).
- **Aksesibilitas**: tombol ikon wajib `aria-label`, target minimal 40 px, `:focus-visible` terlihat, aksi hapus lewat AlertDialog.
- **Teks UI dalam bahasa Indonesia**, singkat dan jelas. Istilah: Pustaka, Impor, Dengar/Baca/Tulis, kalimat, pelajaran.
- **Saat menampilkan kata Mandarin baru ke pengguna** (misalnya di contoh atau teks bantuan), selalu sertakan pinyin.
- Jangan menyimpan data ke server mana pun; aplikasi harus tetap 100% lokal.
- YouTube tidak bisa diputar dari `file://` (error 153) dan tidak bisa diuji di sandbox tanpa akses youtube.com; uji manual lewat `npm run dev`.

## Status & tahapan

Rinciannya di `docs/architecture.md`.

- [x] Tahap 1 — impor JSON + validasi, pustaka IndexedDB, adapter YouTube/file/TTS, mesin sinkron, mode Dengar & Baca, 5 episode bawaan
- [x] Tahap 2 — mode Tulis (pinyin/hanzi, skor per kalimat, petunjuk, lewati)
- [ ] Tahap 2b — ~~mode Dengar dengan tampilan sendiri~~ (selesai di desain ulang); antrean "ulangi" untuk skor < 80%; mode ketat nada
- [x] ~~Tampilan ala DuDu Reader~~ (diganti) — kartu per kalimat/paragraf (`group`), dock bawah dengan 3 sumber, tooltip arti
- [x] Desain ulang 2026 (DESIGN.md) — Tailwind + shadcn, app bar 52 px, ruang kerja 65/35 dengan Media + Inspektur Kata, status kata Baru/Belajar/Hafal, pinyin 3 tingkat, mode Dengar dengan panggung sendiri, dikte dengan diff per huruf + akurasi sesi, Pustaka dengan progres, Bank Kata dengan pencarian/saringan
- [x] Tahap 3 — bank kata: simpan kata dari panel kata (dengan kalimat + detik asal), daftar, flashcard dengan Leitner 1/3/7/14/30 hari, ekspor CSV untuk Anki
- [x] Sinkronkan dari subtitle — tempel transkrip YouTube / file .srt .vtt, kalimat dicocokkan otomatis (LCS), s/e diisi; pratinjau sebelum dipasang
- [ ] Tahap 4 — editor sinkron: tap-to-sync (tekan spasi di awal tiap kalimat) untuk transkrip tanpa timestamp, geser ±0,1 dtk per kalimat, simpan ke JSON
- [ ] Tahap 5 — PWA (bisa dipasang di HP, offline), tampilan HP dirapikan, panduan deploy

## Catatan untuk pengujian manual

Contoh pelajaran ada di `samples/`. `samples/contoh-youtube.json` memakai link video placeholder: ganti `source.url` dengan video Mandarin sungguhan (atau isi kolom Link YouTube saat impor) dan sesuaikan timestamp.
