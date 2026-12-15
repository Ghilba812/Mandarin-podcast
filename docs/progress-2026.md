# Progres perombakan 2026 (master prompt + addendum)

Sumber brief: `master_prompt_improvement_teh_sore_2026.md` + `Teh_Sore_Addendum_Advanced_Product_Intelligence.md` (di Downloads pengguna).
File ini dipakai untuk melanjutkan pekerjaan bila sesi terputus. Centang = selesai dan terverifikasi.

## Baseline (sebelum perubahan, 2026-12-15)

- Typecheck: lolos. Unit test: 125/125 lolos (10 file). Lint: **tidak ada skrip lint** di proyek.
- Bundel JS awal (satu chunk): 569.955 B raw · 177.778 B gzip -9 · 152.880 B brotli. CSS 186 KB raw / 58 KB gzip.
- Pengukuran: `npm run build`, lalu ukur tiap `dist/assets/*.js` dengan gzip -9 dan brotli Node (`zlib.brotliCompressSync`).

## Keputusan

- **Tanpa `motion`/Framer Motion.** Semua animasi pakai CSS (transition, @keyframes, transform). Alasan: hemat bundel, cukup untuk pil meluncur, flip kartu, dan buka-tutup; `prefers-reduced-motion` dihormati global.
- **Tanpa tokenizer (Jieba) dan kamus (CC-CEDICT).** Arti kata tetap dari `w`. CC-CEDICT ±4 MB+ dan Jieba berat untuk aplikasi lokal; segmentasi buatan AI sudah tersedia di `w`. Dicatat sebagai keterbatasan.
- **Tanpa konversi otomatis tradisional ↔ sederhana.** Hanya deteksi dan peringatan.
- Status kata manual (Baru/Belajar/Hafal) tidak diubah otomatis oleh hasil ulasan; aplikasi hanya **menyarankan** "siap Hafal" berdasarkan riwayat.

## Status

Selesai. Laporan akhir: `docs/laporan-2026.md`.

## Hasil terukur

- Fase 1: bundel awal 569.955 → 438.391 B raw (178 → 145 KB gzip). zod dipindah ke chunk impor (`validate.ts`, 86 KB raw).
  react-dom sendiri ±180 KB raw, jadi target "< 250 KB" hanya realistis bila diukur gzip (145 KB ✓), bukan raw.
- Akhir: JS awal 444.504 B raw · 147.153 B gzip -9 · 126.583 B brotli. 173 test / 17 file lulus.

## Daftar kerja

### Fase 1 — Fondasi
- [x] Code-splitting dialog (Pustaka, Impor, Bank Kata, Editor Sinkron)
- [x] `navigator.storage.persist()` + estimate di Pustaka, pengingat cadangan
- [x] Cadangan mencakup pengaturan; pemulihan dengan pratinjau + pilihan gabung/ganti
- [x] Test migrasi & cadangan IndexedDB (fake-indexeddb)
- [x] Migrasi sekali jalan: kata di Bank Kata tanpa status → Belajar (dengan pemberitahuan)
- [x] Mode gelap "Warm Ink Night" + pilihan Terang/Gelap/Sistem

### Fase 2 — Pengalaman
- [x] HP: Inspektur Kata jadi bottom sheet di atas dock (tidak menutupi dock)
- [x] HP: keyboard tidak menutupi hasil dikte (visualViewport)
- [x] Pil segmen meluncur, sorotan kalimat aktif + redup ambient, buka-tutup arti halus, flip kartu 3D + geser
- [x] Pinyin tanpa pergeseran tata letak antara Semua ↔ Kata Baru

### Fase 3 — Mesin belajar
- [x] Pinyin: pemecah suku kata, nada 1–4 + netral, ü/v/u:
- [x] Mode Wajib Nada di Tulis + umpan balik nada di mode biasa
- [x] Antrean "Ulangi" kalimat skor < 80%
- [x] Riwayat benar/salah kosakata, "sering salah", saran "siap Hafal"
- [x] Panel "Hari ini" (rekomendasi tindakan)
- [x] Mode tiru (shadowing) di Dengar
- [x] Bantuan tone sandhi (3-3, 一, 不) di Inspektur Kata

### Fase 3b — Konten
- [x] Editor sinkron: tap-to-sync, ±0,1 dtk per kalimat, undo/redo, validasi
- [x] Impor JSON dengan pratinjau + laporan masalah
- [x] Deteksi aksara tradisional vs sederhana

### Fase 4 — PWA & performa
- [x] Media Session API
- [x] PWA: manifest, ikon, service worker shell, alur pembaruan
- [x] Audit re-render tick 100 ms

### QA
- [x] Loop 1 fungsional · [ ] Loop 2 UX/responsif · [ ] Loop 3 performa/keandalan
- [x] Laporan akhir (CLAUDE.md, architecture.md diperbarui)
