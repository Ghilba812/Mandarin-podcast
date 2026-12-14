# Arsitektur

Versi lengkap dengan diagram: dokumen "Arsitektur pemutar transkrip Mandarin" di Claude.

## Ringkasan keputusan

- **Satu format pelajaran (JSON).** Gemini/AI Studio mengubah transkrip apa pun ke format ini (`docs/lesson-format.md`); aplikasi hanya membaca satu bentuk data.
- **Tiga sumber suara, satu antarmuka** (`MediaAdapter`): YouTube, file lokal, TTS.
- **Tiga mode di atas data yang sama:** Dengar (pasif), Baca (ikuti teks), Tulis (dikte).
- **Semua data di browser** (IndexedDB), tanpa server/login. Cadangan lewat ekspor JSON.
- **Hosting statis di Cloudflare Pages.** YouTube butuh https; artifact Claude dan `file://` tidak bisa.

## Alur data

```
Subtitle YouTube ─┐
Transkrip web ────┼─> Gemini / AI Studio (prompt baku) ─> JSON pelajaran
Audio saja ───────┘                                          │
                                                             v
   Impor + validasi ─> (Editor sinkron, tahap 4) ─> Pustaka (IndexedDB)
                                                             │
   Adapter pemutar ─> Mesin sinkron ─> Mode Dengar/Baca/Tulis ─> Bank kata (tahap 3)
```

## Komponen

| Bagian | File | Catatan |
| --- | --- | --- |
| Adapter YouTube | `src/player/youtube.ts` | IFrame API; waktu dibaca tiap 100 ms; kecepatan yang didukung YouTube saja |
| Adapter media | `src/player/media.ts` | `<audio>`/`<video>` dari blob di IndexedDB |
| TTS | `src/lib/tts.ts` + loop di `engine.ts` | `speechSynthesis` zh-CN per kalimat |
| Mesin sinkron | `src/player/engine.ts`, `sync.ts` | pencarian biner `s`; jeda otomatis di `e`; ulang N×; offset global |
| Penilaian Tulis | `src/lib/grade.ts` | LCS per karakter → per kata; pinyin tanpa nada, ü = v |
| Penyimpanan | `src/lib/db.ts` | stores: `lessons`, `media`, `progress`, `vocab` (DB versi 2) |
| Bank kata | `src/lib/vocab.ts`, `VocabPanel.tsx` | satu entri per hanzi + kalimat/detik asal; Leitner 1/3/7/14/30 hari; CSV (BOM UTF-8) |
| Kartu transkrip | `src/lib/lesson/blocks.ts`, `Transcript.tsx` | per kalimat, atau per paragraf dengan field `group` |

## Mode

| Mode | Perilaku |
| --- | --- |
| Dengar | Putar terus; ulang tiap kalimat N×, jeda, bacakan terjemahan (TTS), lanjut ke pelajaran berikutnya |
| Baca | Kartu transkrip + video mini; hover kata → arti; klik kata → panel kata (Lafalkan, Simpan); ▶ MM:SS → lompat dan putar |
| Tulis | Putar satu kalimat lalu berhenti; ketik pinyin/hanzi; kata benar hijau, salah merah; skor disimpan |

## Tata letak

Mengikuti `docs/references/dudu_reader_baca_dengar_mandarin_interaktif.html` (tampilannya saja; kamus dan tokenizer-nya tidak dipakai, arti kata tetap dari `w`).

- **Toolbar atas**: Pinyin on/off, Per kalimat ↔ Per paragraf (butuh `group`; mode Tulis selalu per kalimat), Semua arti, Kosakata (n), Pustaka, Impor.
- **Kartu**: nomor, ▶ MM:SS, Dengar (TTS kalimat/paragraf), Arti (buka/tutup per kartu). Kartu aktif disorot; di paragraf, kalimat aktif disorot juga.
- **Dock bawah**: sumber YouTube / Audio Lokal / Suara AI untuk pelajaran yang sama, Putar/Jeda, −5/+5 dtk (Suara AI: kalimat sebelum/berikut), waktu, kecepatan, Loop, Auto-scroll, Video, kolom link YouTube + Muat. Tingginya diterbitkan sebagai `--dock-h`.
- **Video mini** mengambang di pojok kanan bawah; saat disembunyikan tetap terpasang (1 px) agar suara jalan.

## Batasan

- Transkrip YouTube tidak bisa diambil otomatis dari browser (CORS) → salin manual.
- Video yang mematikan embed (error 101/150) → unduh audio, pakai `source.type: "file"`.
- Di HP, YouTube berhenti saat layar terkunci; file audio lebih andal untuk mode Dengar.

## Tahapan

Lihat daftar centang di `CLAUDE.md`.
