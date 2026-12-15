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
   Impor: Periksa (validasi + pratinjau) ─> Simpan ─> Pustaka (IndexedDB)
                                                             │
          Sinkronkan dari subtitle / Edit timestamp ─────────┤
                                                             v
   Adapter pemutar ─> Mesin sinkron ─> Mode Dengar/Baca/Tulis ─> Bank kata
```

## Komponen

| Bagian | File | Catatan |
| --- | --- | --- |
| Adapter YouTube | `src/player/youtube.ts` | IFrame API; waktu dibaca tiap 100 ms; kecepatan yang didukung YouTube saja |
| Adapter media | `src/player/media.ts` | `<audio>`/`<video>` dari blob di IndexedDB |
| TTS | `src/lib/tts.ts` + loop di `engine.ts` | `speechSynthesis` zh-CN per kalimat |
| Mesin sinkron | `src/player/engine.ts`, `sync.ts` | pencarian biner `s`; jeda otomatis di `e`; ulang N×; offset global |
| Sinkronkan dari subtitle | `src/lib/subtitle.ts`, `ImportDialog.tsx` | SRT/VTT/teks panel transkrip YouTube → potongan bertimestamp; huruf subtitle diberi waktu (dibagi rata per potongan); tiap kalimat dicari berurutan dengan LCS di potongan sepanjang kalimat; yang tidak ketemu mempertahankan timestamp lama |
| Penilaian Tulis | `src/lib/grade.ts`, `src/lib/pinyin.ts` | LCS per karakter → per kata; nada dibandingkan per suku kata (LCS suku kata). Mode biasa: nada hanya umpan balik. Wajib Nada: skor × (1 − suku kata salah nada / jumlah suku kata); tanpa nada = semua salah |
| Pinyin | `src/lib/pinyin.ts` | tabel ±400 suku kata, pemecahan jumlah suku kata paling sedikit (DP); nada diakritik atau angka (5/0 = netral), ü/v/u:, erhua |
| Sandhi | `src/lib/sandhi.ts` | petunjuk 3-3, 一, 不 di Inspektur Kata; hanya petunjuk, data tidak diubah |
| Antrean ulang | `stats.retryQueue` | kalimat sudah dicoba dengan skor < 80, terendah dulu |
| Hari ini | `src/lib/today.ts`, `TodayPanel.tsx` | ulasan jatuh tempo → antrean dikte → lanjutkan pelajaran → siap Hafal → cadangan (maks 4) |
| Editor timestamp | `src/lib/timing.ts`, `TimingEditor.tsx` | tap-to-sync, ±0,1, isi dari waktu pemutar, undo/redo; akhir ≤ awal memblokir simpan, tumpang tindih/mundur hanya peringatan; engine berhenti mengatur kalimat selama editor terbuka (`engine.editing`) |
| Pratinjau impor | `src/lib/lesson/preview.ts` | jumlah, timestamp, kalimat rusak, tanpa arti/pinyin, aksara; tidak menyimpan apa pun |
| Deteksi aksara | `src/lib/script.ts` | daftar karakter khas sederhana/tradisional; hanya peringatan, tidak pernah konversi |
| Penyimpanan | `src/lib/db.ts`, `src/lib/backup.ts` | stores: `lessons`, `media`, `progress`, `vocab`, `mastery`, `activity` (DB versi 4, upgrade idempoten, migrasi v3→v4 diuji dengan fake-indexeddb). Cadangan v2: pelajaran, progres, kosakata, status kata, riwayat, pengaturan — **tanpa media** (field `activity` opsional, cadangan lama tetap terbaca). Pulihkan: pratinjau → Gabungkan/Ganti semua dalam satu transaksi; data rusak dilewati dan dihitung |
| Penyimpanan persisten | `BackupPanel.tsx` | `navigator.storage.estimate()` + `persist()` atas permintaan pengguna; pengingat cadangan bila > 7 hari |
| Media Session | `src/player/mediaSession.ts` | kalimat + judul di notifikasi, putar/jeda/kalimat sebelum/berikut; YouTube di layar kunci tidak dijamin |
| PWA | `sw/sw.js` (dibuat per build oleh plugin di `vite.config.ts`), `src/pwa.ts`, `public/manifest.webmanifest` | shell offline (navigasi jaringan dulu), `/assets` cache dulu, font di cache terpisah; tidak pernah meng-cache media atau domain lain; versi baru → toast "Muat ulang" |
| Bank kata | `src/lib/vocab.ts`, `VocabDialog.tsx` | satu entri per hanzi + kalimat/detik asal; Leitner 1/3/7/14/30 hari; CSV (BOM UTF-8) |
| Status kata | `src/lib/mastery.ts` | Baru / Belajar / Hafal per hanzi; yang tidak tercatat = Baru; disimpan ke Bank Kata → Belajar |
| Edit kalimat | `src/lib/lesson/edit.ts`, `LineEditor.tsx` | hanzi, pinyin, terjemahan, catatan, pecahan kata (tambah, hapus, gabung, per karakter); pecahan tak cocok hanya peringatan (kalimat ditandai seperti saat impor); hanzi kosong memblokir; simpan per kalimat + toast Urungkan; pelajaran bawaan tidak bisa diedit. `lesson.reviewed` = tanda "sudah diperiksa" manual |
| Kartu kosakata | `VocabDialog.tsx`, `checkWordAnswer` di `src/lib/vocab.ts` | 4 jenis (pengaturan `cardMode`): Hanzi → arti, Arti → hanzi, Dengar (TTS dulu), Dikte (ketik pinyin/hanzi; Wajib Nada berlaku; "Anggap benar" untuk sinonim). Semua memakai Leitner yang sama |
| Loop A–B | `abStep`/`abJump` di `src/player/sync.ts`, `engine.abStep()`, `AbButton` di `Dock.tsx` | YouTube/file saja: klik 1 = A, klik 2 = B (≥ 0,5 dtk setelah A), klik 3 = mati; mengalahkan logika per kalimat; reset saat ganti pelajaran/sumber |
| Riwayat belajar | `src/lib/activity.ts`, `store/activity.ts`, `player/activityTracker.ts`, `HistoryPanel.tsx` | per tanggal lokal: detik memutar (tab terlihat), kalimat yang lewat, dikte (≥ 80%), kartu; ditulis berkelompok tiap 3 dtk; kalender 15 minggu satu warna + runtunan + ringkasan 7 hari, tanpa poin/lencana |
| Kamus | `src/lib/cedict.ts`, `src/lib/dict.ts`, `DictPanel.tsx`, `DictBox.tsx` | CC-CEDICT opsional dari file yang dipilih pengguna (.u8/.txt/.gz; .zip ditolak dengan pesan); database terpisah `tehsore-dict` (tidak ikut cadangan, hapus lewat AlertDialog); Inspektur Kata menampilkan arti Inggris, atau per karakter bila kata tidak ada. Aplikasi tidak pernah mengunduh kamus |
| Kartu transkrip | `src/lib/lesson/blocks.ts`, `modes/ReadView.tsx` | per kalimat, atau per paragraf dengan field `group` |

## Mode

| Mode | Perilaku |
| --- | --- |
| Dengar | Panggung tengah: satu kalimat besar (+ kalimat sebelum/sesudah samar), arti bisa dibuka; ulang 1×/2×/3×, jeda 0–5 dtk, shadowing (jeda 1,2× panjang kalimat, tanpa penilaian lafal), bacakan arti (TTS), lanjut otomatis ke pelajaran berikutnya |
| Baca | Transkrip per kalimat / per paragraf; hover kata → arti; klik kata → Inspektur Kata; ▶ MM:SS, Dengar, Arti per blok; Semua Arti global |
| Tulis | Dikte satu kalimat, berhenti otomatis di `e`; ketik pinyin (nada opsional: mā atau ma1; ü = v) atau hanzi; diff per huruf hijau/merah + umpan balik nada; Wajib Nada; antrean "Ulangi yang lemah"; akurasi sesi + jumlah kalimat ≥ 80% |

## Tata letak

Kontrak visual ada di `DESIGN.md` (token warna, tipografi, jarak, gerak, aturan anti-slop). Referensi DuDu Reader (`docs/references/`) sudah **tidak dipakai** sebagai acuan tampilan; filenya disimpan hanya sebagai arsip.

- **App bar 52 px** (`AppBar.tsx`): Pustaka, judul pelajaran, pil progres · Dengar | Baca | Tulis · Pinyin Mati / Kata Baru / Semua, Kosakata (badge jatuh tempo), + Impor. Di HP, mode pindah ke baris kedua dan pinyin ke popover.
- **Ruang kerja ≥ 1024 px**: dua kolom 65/35. Kiri = mode aktif. Kanan sticky (`Companion.tsx`) = Media 16:9 (`MediaPanel.tsx`, bisa "Audio saja") + Inspektur Kata (`Inspector.tsx`: hanzi, pinyin, arti, kalimat asal, Lafalkan, status 3 tingkat, Simpan ke Bank Kata).
- **< 1024 px**: kolom kanan jadi bottom sheet di atas dock (tanpa layar gelap); terbuka sendiri saat kata diketuk. Selalu terpasang agar pemutar tidak berhenti.
- **Pemutar tidak pernah menutupi teks.** Saat disembunyikan, elemen pemutar tetap terpasang (1 px, `.media-mount.collapsed`) supaya suara jalan.
- **Dock bawah** (`Dock.tsx`): sumber YouTube / Lokal / AI, −5 · Putar · +5 (Suara AI: kalimat sebelum/berikut), timeline (detik, atau nomor kalimat untuk Suara AI), kecepatan 0.75–1.25, Loop Kalimat, Auto-Scroll. Link YouTube dan file lokal dipasang lewat dialog Impor. Tingginya diterbitkan sebagai `--dock-h`.
- **Panel**: Pustaka (sheet kiri: Hari ini, pelajaran, cadangan & penyimpanan), Impor (dialog: JSON, YouTube, file, Sinkronkan), Bank Kata (dialog: Ulasan Hari Ini, Semua Kosakata), Edit timestamp. Semuanya dibuka lewat `openPanel` dan dimuat saat pertama dibuka (`lazy`). Mode Dengar/Tulis juga dimuat saat dibutuhkan.
- **Rendering**: tick engine 100 ms hanya menulis store bila kalimat atau status putar berubah; satu-satunya komponen yang diperbarui berkala adalah timeline dock (250 ms) dan editor timestamp saat terbuka.
- **Pintasan**: Spasi, ←/→, R, T (arti kalimat aktif), 1/2/3 (status kata), S (simpan kata), Esc. Mati saat mengetik atau saat dialog terbuka.

## Batasan

- Transkrip YouTube tidak bisa diambil otomatis dari browser (CORS, dan API resmi hanya untuk pemilik video) → salin dari panel "Tampilkan transkrip" lalu pakai Impor › Sinkronkan.
- Subtitle aksara tradisional tidak cocok dengan pelajaran beraksara sederhana (sekarang diperingatkan; tidak dikonversi).
- Tanpa tokenizer/kamus (Jieba, CC-CEDICT): pecahan kata dan arti dari AI; dikoreksi lewat JSON.
- Petunjuk sandhi memakai aturan buku pelajaran; 一 sebagai angka/urutan tidak terdeteksi.
- Pengaturan hanya berlaku di mode tempat ia terlihat (`effective()` di `player/sync.ts`): ulang/jeda/bacakan arti di Dengar, berhenti tiap kalimat di Baca.
- Video yang mematikan embed (error 101/150) → unduh audio, pakai `source.type: "file"`.
- Di HP, YouTube berhenti saat layar terkunci; file audio lebih andal untuk mode Dengar.

## Tahapan

Lihat daftar centang di `CLAUDE.md`.
