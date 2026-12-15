# Teh Sore — pemutar transkrip Mandarin

Aplikasi web pribadi untuk belajar Mandarin dari video/podcast: video YouTube, file audio/video, atau suara mesin (TTS) diputar bersama transkrip yang tersinkron. Tiap kalimat punya hanzi, pinyin, arti per kata, dan terjemahan bahasa Indonesia. Pemilik: Ghib (pengguna tunggal, bahasa Indonesia, level Mandarin menengah-bawah).

## Perintah

```bash
npm run dev        # server dev di http://localhost:5173
npm test           # unit test (vitest)
npm run typecheck  # tsc --noEmit
npm run lint       # oxlint (.oxlintrc.json; typescript-eslint belum mendukung TS 7)
npm run e2e        # Playwright: alur impor → Baca → edit kalimat → Tulis → cadangan (desktop + HP)
npm run build      # typecheck + build ke dist/
npm run deploy     # build + unggah ke Cloudflare Pages (perlu `npx wrangler login` sekali)
```

Selalu jalankan `npm run typecheck && npm test` sebelum menganggap perubahan selesai; `npm run lint` harus 0 error. Untuk perubahan UI alur utama, jalankan juga `npm run e2e`.

Playwright dipatok ke 1.65 agar memakai Chromium yang sudah ada di cache; kalau dinaikkan, jalankan `npx playwright install chromium`.

## Stack

Vite 8 · React 19 · TypeScript 7 (strict) · Tailwind v4 · shadcn/ui (Radix, di `src/components/ui/`) · lucide-react · zustand (state) · idb (IndexedDB) · zod (validasi impor) · vitest. Font di-host sendiri lewat @fontsource-variable: Plus Jakarta Sans (UI), Noto Serif SC (hanzi), JetBrains Mono (angka). Tanpa server: semua data di browser. Hosting: Cloudflare Pages (statis).

## Struktur

```
src/
  lib/                 logika murni, bebas React — taruh test di sebelahnya (*.test.ts)
    types.ts           Lesson, Line, Word, Progress, Mode
    text.ts            toSeconds, youtubeId, normalizePinyin/Hanzi, formatTime
    lesson/parse.ts    extractJson → normalizeLesson → finishLines; mergeLesson
    lesson/validate.ts zod: normalizeLesson (dimuat saat impor saja)
    lesson/preview.ts  pratinjau impor (masalah, aksara, gabung)
    lesson/blocks.ts   buildBlocks: kartu per kalimat / per paragraf (field `group`)
    lesson/builtin.ts  5 episode bawaan (TTS), format ringkas
    lesson/edit.ts     edit kalimat: draf, cek pecahan kata, gabung/pecah kata
    activity.ts        riwayat belajar per hari: runtunan, total, kisi kalender
    cedict.ts          parser CC-CEDICT (pinyin angka → bertanda)
    dict.ts            kamus lokal di DB terpisah 'tehsore-dict' (impor file, cari, hapus)
    subtitle.ts        baca SRT/VTT/transkrip YouTube + cocokkan kalimat ke subtitle (Sinkronkan)
    grade.ts           penilaian mode Tulis (LCS per karakter, dipetakan ke kata) + cek nada
    pinyin.ts          pecah pinyin ke suku kata + nada (diakritik/angka, ü/v/u:)
    sandhi.ts          petunjuk perubahan nada 3-3, 一, 不 (hanya petunjuk)
    timing.ts          editor timestamp: geser, tap, validasi, undo/redo
    script.ts          deteksi hanzi tradisional/sederhana (peringatan saja)
    today.ts           rekomendasi panel Hari ini
    backup.ts          rencana pemulihan cadangan, pengingat cadangan (murni)
    mastery.ts         status kata Baru/Belajar/Hafal + mode pinyin
    stats.ts           progres, akurasi sesi, kalimat dikuasai
    vocab.ts           bank kata: VocabItem, Leitner 1/3/7/14/30, studyDeck, toCsv
    db.ts              IndexedDB v4: lessons, media (blob), progress, vocab, mastery, activity; cadangan v2, pulihkan gabung/ganti, migrasi (test: db.test.ts dengan fake-indexeddb)
    tts.ts             Web Speech API
    prompt.ts          prompt Gemini (sinkronkan dengan docs/gemini-prompt.md)
  player/
    types.ts           MediaAdapter: play/pause/seek/time/setRate/destroy
    youtube.ts         adapter YouTube IFrame API
    media.ts           adapter <audio>/<video>
    sync.ts            locate() + isControlled() (murni, ada test)
    engine.ts          PlaybackEngine singleton: tick 100 ms, ulang/jeda/shadowing/berhenti, loop TTS, lanjut pelajaran
    mediaSession.ts    Media Session API (progressive enhancement)
    activityTracker.ts catat detik memutar + kalimat ke riwayat
  store/
    settings.ts        pengaturan (persist ke localStorage)
    app.ts             pustaka, pelajaran aktif, indeks, progres, sumber aktif (src/ytUrl), bank kata, edit kalimat, toast
    activity.ts        riwayat belajar (ditulis berkelompok tiap 3 dtk)
  components/          UI React (kontrak visual: DESIGN.md)
    AppBar             52 px: Pustaka, judul, progres · mode · pinyin 3 tingkat, Kosakata (badge), Impor
    Companion          kolom kanan 35% (bottom sheet di atas dock < 1024 px): MediaPanel + Inspector
    MediaPanel         viewport 16:9; memasang adapter ke engine (attach/detach); "Audio saja" = mount 1 px
    Inspector          Inspektur Kata: arti, kalimat asal, Lafalkan, status Baru/Belajar/Hafal, Simpan
    modes/             ReadView (Baca), ListenView (Dengar), WriteView (Tulis), LessonMeta
    Words, Tooltip     kata per ruby (data-m = status) / arti saat hover
    Dock               sumber, −5/Putar/+5, timeline, kecepatan, Loop A–B, Loop Kalimat, Auto-Scroll
    LibrarySheet       Pustaka: Hari ini (TodayPanel), progres, unduh JSON, hapus (AlertDialog)
    BackupPanel        cadangan, pulihkan dengan pratinjau, status & perlindungan penyimpanan
    TimingEditor       Edit timestamp (lazy)
    LineEditor         Edit kalimat: hanzi/pinyin/arti/catatan + pecahan kata (lazy, ikon pensil di kartu)
    HistoryPanel       kalender riwayat di Pustaka
    DictPanel, DictBox pasang/hapus kamus CC-CEDICT; arti kamus di Inspektur Kata
    ImportDialog       JSON pelajaran (Periksa → pratinjau → Simpan), link YouTube, file lokal, Sinkronkan dari subtitle
    VocabDialog        Bank Kata: Ulasan (Hanzi→arti, Arti→hanzi, Dengar, Dikte) + Semua Kosakata (cari, saring, CSV)
    Segmented, ui/     kontrol segmen (ToggleGroup) + primitif shadcn
  hooks/useShortcuts.ts  Spasi, ←/→, R, T, 1/2/3, S, Esc
  hooks/useTheme.ts      kelas .dark (Terang/Gelap/Sistem)
  hooks/useKeyboard.ts   keyboard HP via visualViewport
  pwa.ts                 daftar service worker (produksi saja) + toast versi baru
sw/sw.js               templat service worker; vite.config.ts menyuntik versi + daftar precache
public/                manifest, ikon, _headers Cloudflare
docs/                  arsitektur, format JSON, prompt, progress-2026.md
samples/               contoh pelajaran JSON
```

## Aliran data

Transkrip (YouTube/podcast/audio) → Gemini dengan prompt baku → JSON pelajaran → Impor (`extractJson` → `normalizeLesson`, validasi zod) → IndexedDB → `openLesson` (`finishLines`, `src` = `source.type`) → MediaPanel membuat adapter sesuai `src` → `engine.attach` → engine menulis `index`/`playing` ke store → komponen merender.

Sumber suara bisa diganti per pelajaran lewat dock (`setSrc`): YouTube (`ytUrl`, disimpan di `source.url` untuk pelajaran milik sendiri), Audio Lokal (blob di store `media`), atau Suara AI (TTS). Engine memakai `getApp().src`, bukan `lesson.source.type`.

## Aturan penting

- **Format pelajaran** didefinisikan di `docs/lesson-format.md` dan `lib/lesson/parse.ts`. Kalau formatnya diubah, ubah keduanya, plus `lib/prompt.ts` dan `docs/gemini-prompt.md`.
- **Engine bukan React.** Logika waktu/pemutaran ada di `player/engine.ts` dan membaca store lewat `getState()`. Komponen tidak boleh mengatur pemutar langsung; selalu lewat `engine.*`.
- **`isControlled`** (`player/sync.ts`): bila mode Tulis, Loop, ulang > 1 atau jeda > 0 (hanya di Dengar), atau berhenti tiap kalimat (hanya di Baca), engine yang memutuskan pindah kalimat di `e`. Kalau tidak, indeks cukup mengikuti waktu video.
- **Penilaian pinyin** mengabaikan spasi dan tanda baca; ü = v. Nada: umpan balik saja, kecuali Wajib Nada aktif (mā atau ma1; netral = tanpa tanda/5/0). Pembanding nada = nada asli kata di JSON (tanpa sandhi).
- **Kamus dan file besar tidak pernah diunduh aplikasi.** CC-CEDICT dipilih pengguna dari file; data kamus di DB terpisah dan tidak ikut cadangan.
- **Data belajar tidak diubah diam-diam.** Status kata tidak pernah diubah otomatis oleh ulasan (hanya saran "siap Hafal"); impor menampilkan pratinjau; pemulihan cadangan menampilkan rencana dulu; editor timestamp hanya memperingatkan tumpang tindih.
- **Warna hanya lewat token** (`DESIGN.md`), termasuk tema gelap. Jangan menulis hex di komponen.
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
- [x] Tahap 2b — mode Dengar dengan tampilan sendiri; antrean "ulangi" untuk skor < 80%; Wajib Nada
- [x] ~~Tampilan ala DuDu Reader~~ (diganti) — kartu per kalimat/paragraf (`group`), dock bawah dengan 3 sumber, tooltip arti
- [x] Desain ulang 2026 (DESIGN.md) — Tailwind + shadcn, app bar 52 px, ruang kerja 65/35 dengan Media + Inspektur Kata, status kata Baru/Belajar/Hafal, pinyin 3 tingkat, mode Dengar dengan panggung sendiri, dikte dengan diff per huruf + akurasi sesi, Pustaka dengan progres, Bank Kata dengan pencarian/saringan
- [x] Tahap 3 — bank kata: simpan kata dari panel kata (dengan kalimat + detik asal), daftar, flashcard dengan Leitner 1/3/7/14/30 hari, ekspor CSV untuk Anki
- [x] Sinkronkan dari subtitle — tempel transkrip YouTube / file .srt .vtt, kalimat dicocokkan otomatis (LCS), s/e diisi; pratinjau sebelum dipasang
- [x] Tahap 4 — editor timestamp: tap-to-sync, geser ±0,1 dtk per kalimat, undo/redo, validasi
- [x] Tahap 5 — PWA (manifest, offline shell, pembaruan), bottom sheet HP, keyboard dikte
- [x] Peningkatan 2026 (rincian `docs/progress-2026.md`): cadangan v2 + pulihkan dengan pratinjau, migrasi teruji, tema gelap, gerak CSS, nada/sandhi, kosakata ingat/lupa, Hari ini, shadowing, pratinjau impor, deteksi aksara, Media Session
- [x] Peningkatan Desember 2026: edit kalimat + tanda sudah diperiksa, kartu dua arah + dengar + dikte kata, loop A–B, riwayat belajar (DB v4), kamus CC-CEDICT lokal, oxlint, E2E Playwright
- [ ] Belum: panduan deploy tertulis, uji di perangkat fisik, push ke GitHub

## Catatan untuk pengujian manual

Contoh pelajaran ada di `samples/`. `samples/contoh-youtube.json` memakai link video placeholder: ganti `source.url` dengan video Mandarin sungguhan (atau isi kolom Link YouTube saat impor) dan sesuaikan timestamp.
