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
    lesson/builtin.ts  5 episode bawaan (TTS), format ringkas
    grade.ts           penilaian mode Tulis (LCS per karakter, dipetakan ke kata)
    db.ts              IndexedDB: lessons, media (blob), progress; ekspor/impor cadangan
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
    app.ts             pustaka, pelajaran aktif, indeks kalimat, progres, aksi impor
  components/          UI React; Stage memasang adapter ke engine (attach/detach)
  hooks/useShortcuts.ts  Spasi, ←/→, R, Esc
docs/                  arsitektur, format JSON, prompt
samples/               contoh pelajaran JSON
```

## Aliran data

Transkrip (YouTube/podcast/audio) → Gemini dengan prompt baku → JSON pelajaran → Impor (`extractJson` → `normalizeLesson`, validasi zod) → IndexedDB → `openLesson` (`finishLines`) → Stage membuat adapter → `engine.attach` → engine menulis `index`/`playing` ke store → komponen merender.

## Aturan penting

- **Format pelajaran** didefinisikan di `docs/lesson-format.md` dan `lib/lesson/parse.ts`. Kalau formatnya diubah, ubah keduanya, plus `lib/prompt.ts` dan `docs/gemini-prompt.md`.
- **Engine bukan React.** Logika waktu/pemutaran ada di `player/engine.ts` dan membaca store lewat `getState()`. Komponen tidak boleh mengatur pemutar langsung; selalu lewat `engine.*`.
- **`isControlled`**: bila mode Tulis, ulang > 1, jeda > 0, atau berhenti tiap kalimat, engine yang memutuskan pindah kalimat di `e`. Kalau tidak, indeks cukup mengikuti waktu video.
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
- [ ] Tahap 3 — bank kata: simpan kata dari popover (dengan kalimat + detik asal), pengulangan Leitner 1/3/7/14/30 hari, ekspor CSV untuk Anki
- [ ] Tahap 4 — editor sinkron: tap-to-sync (tekan spasi di awal tiap kalimat) untuk transkrip tanpa timestamp, geser ±0,1 dtk per kalimat, simpan ke JSON
- [ ] Tahap 5 — PWA (bisa dipasang di HP, offline), tampilan HP dirapikan, panduan deploy

## Catatan untuk pengujian manual

Contoh pelajaran ada di `samples/`. `samples/contoh-youtube.json` memakai link video placeholder: ganti `source.url` dengan video Mandarin sungguhan (atau isi kolom Link YouTube saat impor) dan sesuaikan timestamp.
