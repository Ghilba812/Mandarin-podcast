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

Vite 8 · React 19 · TypeScript 7 (strict) · zustand (state) · idb (IndexedDB) · zod (validasi impor) · vitest. Tanpa server: semua data di browser. Hosting: Cloudflare Pages (statis).

## Struktur

```
src/
  lib/                 logika murni, bebas React — taruh test di sebelahnya (*.test.ts)
    types.ts           Lesson, Line, Word, Progress, Mode
    text.ts            toSeconds, youtubeId, normalizePinyin/Hanzi, formatTime
    lesson/parse.ts    extractJson → normalizeLesson → finishLines; mergeLesson
    lesson/blocks.ts   buildBlocks: kartu per kalimat / per paragraf (field `group`)
    lesson/builtin.ts  5 episode bawaan (TTS), format ringkas
    grade.ts           penilaian mode Tulis (LCS per karakter, dipetakan ke kata)
    vocab.ts           bank kata: VocabItem, Leitner 1/3/7/14/30, studyDeck, toCsv
    db.ts              IndexedDB: lessons, media (blob), progress, vocab; ekspor/impor cadangan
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
  components/          UI React (tata letak ala DuDu Reader):
    Topbar             Pinyin, Per kalimat/paragraf, Semua arti, Kosakata, Pustaka, Impor
    Hero               judul pelajaran, mode Dengar/Baca/Tulis, Pengaturan
    Transcript         kartu per kalimat/paragraf; WritePanel di kartu aktif saat mode Tulis
    Tooltip/WordPanel  arti saat hover (desktop) / panel kata saat klik (Lafalkan, Simpan)
    Player             video mini mengambang; memasang adapter ke engine (attach/detach)
    Dock               sumber (YouTube/Audio Lokal/Suara AI), Putar, ±5 dtk, waktu, kecepatan, Loop, Auto-scroll, Video, link YouTube
    VocabPanel         bank kata: daftar, flashcard, ekspor CSV
  hooks/useShortcuts.ts  Spasi, ←/→, R, Esc
docs/                  arsitektur, format JSON, prompt
samples/               contoh pelajaran JSON
```

## Aliran data

Transkrip (YouTube/podcast/audio) → Gemini dengan prompt baku → JSON pelajaran → Impor (`extractJson` → `normalizeLesson`, validasi zod) → IndexedDB → `openLesson` (`finishLines`, `src` = `source.type`) → Player membuat adapter sesuai `src` → `engine.attach` → engine menulis `index`/`playing` ke store → komponen merender.

Sumber suara bisa diganti per pelajaran lewat dock (`setSrc`): YouTube (`ytUrl`, disimpan di `source.url` untuk pelajaran milik sendiri), Audio Lokal (blob di store `media`), atau Suara AI (TTS). Engine memakai `getApp().src`, bukan `lesson.source.type`.

## Aturan penting

- **Format pelajaran** didefinisikan di `docs/lesson-format.md` dan `lib/lesson/parse.ts`. Kalau formatnya diubah, ubah keduanya, plus `lib/prompt.ts` dan `docs/gemini-prompt.md`.
- **Engine bukan React.** Logika waktu/pemutaran ada di `player/engine.ts` dan membaca store lewat `getState()`. Komponen tidak boleh mengatur pemutar langsung; selalu lewat `engine.*`.
- **`isControlled`**: bila mode Tulis, ulang > 1, jeda > 0, berhenti tiap kalimat, atau Loop, engine yang memutuskan pindah kalimat di `e`. Kalau tidak, indeks cukup mengikuti waktu video.
- **Penilaian pinyin** mengabaikan nada, spasi, dan tanda baca; ü = v. Mode ketat nada belum ada.
- **Teks UI dalam bahasa Indonesia**, singkat dan jelas. Istilah: Pustaka, Impor, Dengar/Baca/Tulis, kalimat, pelajaran.
- **Saat menampilkan kata Mandarin baru ke pengguna** (misalnya di contoh atau teks bantuan), selalu sertakan pinyin.
- Jangan menyimpan data ke server mana pun; aplikasi harus tetap 100% lokal.
- YouTube tidak bisa diputar dari `file://` (error 153) dan tidak bisa diuji di sandbox tanpa akses youtube.com; uji manual lewat `npm run dev`.

## Status & tahapan

Rinciannya di `docs/architecture.md`.

- [x] Tahap 1 — impor JSON + validasi, pustaka IndexedDB, adapter YouTube/file/TTS, mesin sinkron, mode Dengar & Baca, 5 episode bawaan
- [x] Tahap 2 — mode Tulis (pinyin/hanzi, skor per kalimat, petunjuk, lewati)
- [ ] Tahap 2b — mode Dengar dengan tampilan sendiri (kalimat besar, layar minimal); antrean "ulangi" untuk skor < 80%; mode ketat nada
- [x] Tampilan ala DuDu Reader — kartu per kalimat/paragraf (`group`), dock bawah dengan 3 sumber, video mini, tooltip arti, panel kata
- [x] Tahap 3 — bank kata: simpan kata dari panel kata (dengan kalimat + detik asal), daftar, flashcard dengan Leitner 1/3/7/14/30 hari, ekspor CSV untuk Anki
- [ ] Tahap 4 — editor sinkron: tap-to-sync (tekan spasi di awal tiap kalimat) untuk transkrip tanpa timestamp, geser ±0,1 dtk per kalimat, simpan ke JSON
- [ ] Tahap 5 — PWA (bisa dipasang di HP, offline), tampilan HP dirapikan, panduan deploy

## Catatan untuk pengujian manual

Contoh pelajaran ada di `samples/`. `samples/contoh-youtube.json` memakai link video placeholder: ganti `source.url` dengan video Mandarin sungguhan (atau isi kolom Link YouTube saat impor) dan sesuaikan timestamp.
