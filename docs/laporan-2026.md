# Laporan peningkatan Teh Sore 2026

Dasar: commit `210d7f5`. Hasil: lima commit lokal (`1c00b1b`, `800db59`, `a52114e`, `be217b1`, `a723884`) + commit dokumentasi/QA. Belum di-push.

## A. Ringkasan

| Area | Yang berubah |
| --- | --- |
| Data aman | Cadangan v2 (pelajaran, progres, kosakata, status kata, pengaturan; **tanpa media**). Pulihkan lewat pratinjau: Gabungkan atau Ganti semua, satu transaksi, data rusak dilewati dan dihitung. Status dan perlindungan penyimpanan (`estimate`/`persist`). Pengingat cadangan > 7 hari. Migrasi DB v2→v3 dan migrasi status kata diuji. |
| Pemutaran | Shadowing di Dengar. Editor timestamp (tap-to-sync, ±0,1 dtk, undo/redo, validasi). Media Session. Engine diam saat editor terbuka. |
| Ketepatan Mandarin | Pemecah pinyin + nada (diakritik/angka, netral, ü/v/u:, erhua). Wajib Nada; di mode biasa nada hanya umpan balik. Petunjuk sandhi 3-3, 一, 不. Deteksi aksara tradisional/campuran (peringatan, tanpa konversi). |
| Belajar | Antrean ulang kalimat < 80%. Kosakata mencatat ingat/lupa/berturut-turut/terakhir; saringan Sering lupa dan Siap Hafal (saran, tidak otomatis). Panel Hari ini. Impor dua langkah dengan pratinjau masalah. |
| Tampilan | Tema gelap Warm Ink Night (kontras diukur). Bottom sheet HP di atas dock. Keyboard dikte tidak menutupi hasil. Pil segmen meluncur, sorotan kalimat aktif, buka-tutup halus, flip kartu 3D + geser, pinyin tanpa geser tata letak. Semua gerak dimatikan oleh `prefers-reduced-motion`. |
| PWA & performa | Manifest, ikon, service worker per build (shell offline, tanpa cache media/domain lain), toast versi baru. Dialog dan mode Dengar/Tulis dimuat saat dibutuhkan; zod dipisah. |

## B. File

74 file (tanpa `package-lock.json`): 3.029 baris tambah, 396 hapus.

- **Baru (logika murni + test):** `lib/backup.ts`, `lib/pinyin.ts`, `lib/sandhi.ts`, `lib/timing.ts`, `lib/script.ts`, `lib/today.ts`, `lib/lesson/validate.ts`, `lib/lesson/preview.ts`; test: `backup`, `db` (fake-indexeddb), `pinyin` (+ sandhi + nada), `timing`, `script`, `today`, `lesson/preview`.
- **Baru (UI/infrastruktur):** `BackupPanel`, `TodayPanel`, `TimingEditor`, `hooks/useTheme`, `hooks/useKeyboard`, `player/mediaSession`, `pwa.ts`, `sw/sw.js`, `public/` (manifest, ikon SVG + PNG 180/192/512, `_headers`).
- **Diubah:** `App`, `AppBar`, `Companion`, `Dock`, `ImportDialog`, `Inspector`, `LibrarySheet`, `MediaPanel`, `Segmented`, `Toast`, `Tooltip`, `VocabDialog`, `Words`, mode `Listen/Read/WriteView`, primitif `ui/` (warna → token), `lib/db`, `lib/grade`, `lib/stats`, `lib/vocab`, `lesson/parse`, `player/engine`, `player/sync`, `store/app`, `store/settings`, `styles.css`, `index.html`, `vite.config.ts`, `package.json` (devDependency `fake-indexeddb`).
- **Dokumen:** `CLAUDE.md`, `DESIGN.md`, `docs/architecture.md`, `docs/progress-2026.md`, laporan ini.

## C. Hasil uji

| Pemeriksaan | Sebelum | Sesudah |
| --- | --- | --- |
| `npm run typecheck` | lulus | lulus |
| `npm test` | 125 test / 10 file | **173 test / 17 file**, semua lulus |
| `npm run build` | lulus (peringatan > 500 kB) | lulus, tanpa peringatan |
| Lint | tidak ada skrip lint | tidak ada skrip lint (tidak ditambahkan) |
| E2E | tidak ada | tidak ada |

Yang dicakup unit test baru: migrasi v2→v3 dengan data, buka ulang idempoten, migrasi status kata sekali jalan, ekspor→pulihkan (gabung/ganti), media tidak terhapus saat ganti, data rusak dilewati, rencana pemulihan + ringkasan, pengingat cadangan, saringan pengaturan, pemecah pinyin, nada di Tulis (biasa/wajib/tanpa nada/angka vs diakritik), sandhi, antrean ulang, riwayat kosakata + saran Hafal, shadowing, editor timestamp (geser, tap, validasi, undo/redo), deteksi aksara, pratinjau impor, Hari ini.

## D. Performa

Cara ukur: `npm run build`, lalu tiap file `dist/assets` diukur mentah, gzip -9, dan brotli (Node `zlib`). "Awal" = JS/CSS yang dirujuk `index.html`.

| | Mentah | gzip -9 | brotli |
| --- | --- | --- | --- |
| JS awal, sebelum | 569.955 B | 177.778 B | 152.880 B |
| JS awal, sesudah | **444.504 B** | **147.153 B** | **126.583 B** |
| CSS awal (sesudah) | 192.528 B | 57.463 B | 37.639 B |
| Semua JS (18 chunk) | 624.428 B | 208.414 B | 181.058 B |

JS awal turun 22% meski fiturnya bertambah. **Target "< 250 KB" hanya tercapai bila diukur gzip** (147 KB). Ukuran mentah tidak tercapai: react-dom sendiri sekitar 180 KB mentah. CSS besar karena `@font-face` per rentang unicode Noto Serif SC; file fontnya hanya diunduh bila karakternya dipakai.

Render: tick engine 100 ms hanya menulis store saat kalimat atau status putar berubah; hanya timeline dock (250 ms) yang diperbarui berkala. Ini hasil membaca kode, belum diprofil dengan React Profiler.

## E. Verifikasi UX (pane browser Claude, bukan perangkat fisik)

- 390 / 768 / 1024 / 1440 px: tidak ada scroll horizontal; app bar 52 px (HP: dua baris karena tab mode). Di 390 px judul sempat terpotong karena tombol tema baru; tema dipindah ke popover Tampilan.
- Bottom sheet HP: bawah sheet = atas dock (739 px), dock tetap bisa diklik.
- Tema gelap: dicek di 1280/1440; kontras token dihitung (tabel di `DESIGN.md`).
- Tulis + Wajib Nada: "Skor huruf 23% → 21% karena nada", daftar `shì → shí`.
- Pratinjau impor: campuran aksara, timestamp mundur, kalimat tanpa arti terdeteksi; validasi YouTube tanpa link tetap menolak.
- Editor timestamp: 40 klik cepat beruntun dihitung benar (sempat bug, sudah diperbaiki), undo, simpan; akhir ≤ awal sekarang memblokir simpan.
- PWA (build produksi, `vite preview`): SW aktif, shell + chunk di-precache, font di cache terpisah, Media Session berisi kalimat; **aplikasi terbuka setelah server dimatikan**.
- Keyboard HP (`visualViewport`) **belum diuji di HP sungguhan**; di pane browser keyboard virtual tidak muncul.

## F. Keamanan data

- Tidak ada server, akun, analytics, atau telemetri baru. Service worker hanya meng-cache file aplikasi sendiri; YouTube dan media tidak pernah di-cache.
- Pemulihan cadangan: pratinjau dulu; Ganti semua lewat dialog merah dengan tombol "Ekspor cadangan saat ini"; satu transaksi (gagal = tidak ada yang berubah); file media tidak pernah dihapus.
- Satu perubahan data otomatis: kata lama di Bank Kata tanpa status ditandai Belajar sekali, diberi tahu lewat toast, bisa diubah di Inspektur Kata, dan diuji idempoten. Aturan ini sudah berlaku untuk kata baru sejak desain ulang; migrasinya hanya menyamakan data lama.
- Status kata tidak pernah diubah oleh ulasan; hanya ada saran "Tandai Hafal".
- Simpan editor timestamp ke pelajaran TTS yang kini memakai media mencatat jenis sumbernya (disebut di pesan).
- `persist()` hanya atas klik pengguna, dengan penjelasan.

## G. Keterbatasan (jujur)

- Belum diuji di HP/tablet fisik (keyboard, layar kunci, pemasangan PWA, iOS Safari).
- YouTube tidak bisa diuji di sandbox; Media Session untuk YouTube di layar kunci tidak dijamin.
- Tanpa lint, tanpa E2E; UI dicek manual di pane browser.
- Tanpa Jieba/CC-CEDICT: pecahan kata dan arti masih dari AI. Deteksi aksara memakai ±400 karakter umum, bukan kamus lengkap.
- Penilaian nada membandingkan dengan nada asli kata (bukan nada setelah sandhi); petunjuk sandhi tidak mengenali 一 sebagai angka/urutan.
- Shadowing hanya memberi jeda; tidak ada penilaian lafal.
- Tidak ada penanda "belum diverifikasi" yang tersimpan per pelajaran; peringatannya hanya muncul di pratinjau impor.
- Panduan deploy tertulis belum dibuat (`npm run deploy` sudah ada).

Nilai jujur (1–10, pendapat sendiri, belum diuji pengguna): data aman 8 · pemutaran 7 · ketepatan Mandarin 7 · UX 7 · kesederhanaan kode 7. Bukan "siap produksi": perlu uji di perangkat fisik dulu.

## H. Tambahan Desember 2026

| Fitur | Inti | Uji |
| --- | --- | --- |
| Edit kalimat | ikon pensil di kartu Baca → dialog hanzi/pinyin/terjemahan/catatan + pecahan kata; simpan per kalimat dengan toast Urungkan; "Tandai sudah diperiksa" di kepala pelajaran, "Belum diperiksa" di Pustaka | `lesson/edit.test.ts` (6), E2E |
| Kartu kosakata | Hanzi → arti, Arti → hanzi, Dengar, Dikte kata (pinyin/hanzi, Wajib Nada berlaku) | `vocab.test.ts` (dikte kata), cek di pane browser |
| Loop A–B | tombol A–B di dock untuk YouTube/file | `sync.test.ts` (loop A–B) |
| Riwayat belajar | kalender 15 minggu, runtunan, menit/dikte ≥ 80%/kartu 7 hari; store `activity` (DB v4), ikut cadangan | `activity.test.ts` (6), `db.test.ts` (migrasi v3→v4, cadangan) |
| Kamus CC-CEDICT | impor file sendiri (.u8/.txt/.gz) ke DB terpisah; arti Inggris di Inspektur Kata | `cedict.test.ts` (4), `dict.test.ts` (2) |
| Lint | oxlint: 0 error; 6 peringatan `set-state-in-effect` (pola reset saat dialog dibuka, disengaja) | `npm run lint` |
| E2E | Playwright 1.65: impor → Baca → edit kalimat → Tulis (100%) → ekspor cadangan, di desktop 1440 px dan Pixel 7 | `npm run e2e`: 2/2 lulus |

Hasil akhir: typecheck lulus · 195 unit test di 21 file lulus · build tanpa peringatan · E2E 2/2.

Keputusan yang perlu diketahui:
- **ESLint diganti oxlint.** typescript-eslint 8 hanya mendukung TypeScript < 6.1, sedangkan proyek memakai TS 7. Aturannya setara (react-hooks, jsx-a11y, correctness).
- **Kamus tidak ikut cadangan.** Ukurannya puluhan MB dan bisa dipasang ulang dari file. Kamu unduh sendiri dari MDBG (CC BY-SA 4.0); aplikasi tidak mengakses internet.
- **Riwayat hanya mencatat angka agregat per hari.** Tidak ada poin, lencana, atau notifikasi. Detik dihitung hanya saat tab terlihat dan sedang memutar.
- **DB naik ke v4.** Upgrade hanya menambah store `activity`; data lama tidak disentuh (diuji).
