# DESIGN.md — kontrak token Teh Sore

Satu sumber kebenaran untuk tampilan. Semua komponen memakai token di bawah (didefinisikan di `src/styles.css`, dipetakan ke variabel shadcn/ui). Jangan menambah warna, radius, bayangan, atau kurva gerak di luar daftar ini tanpa memperbarui berkas ini dulu.

Acuan rasa: Readlang, Migaku, Linear, Apple Podcasts. Mode permukaan: **Operate + Read** — alat belajar yang dipakai lama, jadi presisi dan ketenangan lebih penting daripada efek.

## Warna (palet editorial 60-30-10)

| Token | Nilai | Peran |
| --- | --- | --- |
| `--bg-ground` | `#FAF9F6` | 60% — kanvas kertas hangat untuk membaca Mandarin lama |
| `--bg-surface` | `#FFFFFF` | panel Inspektur, kalimat aktif, modal, dock |
| `--bg-subtle` | `#F2F0EA` | kontrol segmen, hover, pil sekunder |
| `--ink-primary` | `#111111` | teks utama, kontras tinggi |
| `--ink-secondary` | `#66645E` | metadata, label sekunder (kontras 5.6:1 di atas ground) |
| `--border-hairline` | `#E5E3DC` | `1px solid` pemisah struktur — bukan bayangan tebal |
| `--accent-primary` | `#D93829` | 10% — merah stempel: indikator aktif, CTA utama, progres |
| `--ok` | `#15803D` | jawaban benar di mode Tulis |
| `--bad` | `#D93829` | jawaban salah di mode Tulis |

Token tambahan (2026): `--accent-ink` (teks/ikon merah, kontras ≥ 4,5:1 — `#C4301F` terang, `#F06A55` gelap; `--accent-primary` tetap untuk isian tombol), `--on-accent`, `--bad-bg`, `--learn-bg-hover`, `--inverse-bg/-ink/-ink-2/-accent` (tooltip, toast, kata terpilih), `--scrim`, `--shadow-color` (RGB untuk `rgb(var(--shadow-color)/α)`), `--media-bg`. Kelas Tailwind: `text-accent-ink`, `bg-bad-bg`, `bg-inverse`, `text-inverse-ink`, `text-on-accent`. Jangan menulis warna hex di komponen.

### Tema gelap "Warm Ink Night" (kelas `.dark` di `<html>`)

| Token | Nilai |
| --- | --- |
| `--bg-ground` / `--bg-surface` / `--bg-subtle` | `#121110` / `#1B1A18` / `#252320` |
| `--ink-primary` / `--ink-secondary` | `#ECE9E2` (15,6:1) / `#A39F96` (≥ 5,9:1 di semua permukaan) |
| `--border-hairline` | `#2E2C28` |
| `--accent-ink` / `--bad` | `#F06A55` (5,7:1 di surface) |
| `--ok` | `#5FBF7F` |
| `--learn-bg` / `--learn-ink` | `#33270F` / `#F5C46B` (9:1) |

Pilihan Terang / Gelap / Sistem ada di popover Tampilan (ikon T di app bar). Skrip kecil di `index.html` memasang kelas sebelum render pertama agar tidak berkedip. Varian Tailwind `dark:` mengikuti kelas, bukan media query.

Aturan: satu aksen per tampilan. Merah hanya untuk hal yang aktif/penting (tombol Putar, mode aktif, progres, CTA). Elevasi dideklarasikan sekali: border hairline **atau** bayangan, tidak keduanya; bayangan hanya untuk lapisan yang mengambang (modal, popover, tooltip, drawer).

### Status penguasaan kata (gaya Migaku/LingQ)

| Status | Tampilan | Catatan |
| --- | --- | --- |
| `Baru` | garis bawah `1.5px dotted #D93829` | bawaan semua kata |
| `Belajar` | latar `#FEF3C7`, teks `#92400E` | otomatis saat kata disimpan ke Bank Kata |
| `Hafal` | tinta biasa `#111111`, tanpa hiasan | berlaku untuk semua kemunculan kata di semua pelajaran |

## Tipografi & angka

| Peran | Huruf | Catatan |
| --- | --- | --- |
| UI | `Plus Jakarta Sans Variable` | 13–15 px, berat 500/600 untuk label |
| Bacaan Mandarin | `Noto Serif SC Variable` (cadangan `PingFang SC`) | `line-height: 2.1` saat pinyin tampil, `1.8` saat mati |
| Angka & waktu | `JetBrains Mono Variable` + `tabular-nums` | timestamp `00:14`, kecepatan `1.0×`, interval Leitner, skor dikte |

Semua huruf di-host sendiri lewat `@fontsource-variable` (tetap jalan offline). Judul `text-balance`, paragraf `text-pretty`. Jangan mengubah `letter-spacing` kecuali pinyin.

Skala: 12 (meta) · 13 (label) · 14 (isi UI) · 16 (judul panel) · 20 (judul pelajaran) · 24 (Hanzi Baca) · 36–44 (Hanzi Dengar/Tulis, Inspektur).

## Ruang & geometri

- Grid **4 px**: semua padding/margin/gap kelipatan 4 (`gap-1` = 4, `gap-2` = 8, `p-3` = 12, `p-4` = 16, `p-6` = 24).
- Radius konsentris: **12 px** kartu ruang kerja/modal, **8 px** panel dalam, **6 px** tombol & input; pil penuh untuk lencana kecil.
- Target sentuh minimal **40 px** (tombol ikon `size-10`).
- App bar **52 px**, dock **64 px** (desktop).
- Ruang kerja desktop: kiri **65%** (panggung belajar), kanan **35%** sticky (Media + Inspektur Kata). Di bawah 1024 px kolom kanan menjadi **bottom sheet** tanpa layar gelap, duduk tepat di atas dock (dock tetap terlihat dan bisa dipakai), maks 72dvh, ditutup dengan ×, Esc, atau geser pegangan ke bawah.
- Keyboard HP (mode Tulis): `useKeyboard` membaca `visualViewport`; dock turun dan input/hasil digulir ke tampilan.

## Lapisan (z-index tetap)

`base 0` · `sticky 10` (app bar, kolom kanan) · `dock 20` · `drawer 30` · `overlay 40` · `modal 50` · `toast 60` · `tooltip 70`.

## Gerak

- Kurva: `cubic-bezier(0.22, 1, 0.36, 1)` selama **180 ms** (`--ease-out`, `--dur`). Pegas ringan `--spring` = `cubic-bezier(0.34, 1.32, 0.64, 1)` hanya untuk pil segmen, flip kartu, dan umpan balik status kata.
- Tekan tombol: `transform: scale(0.97)`.
- Pola gerak (semua CSS, tanpa pustaka animasi): pil segmen meluncur (`.seg-pill-move`), kalimat aktif disorot dan kalimat lain diredupkan ke 50% hanya saat diputar (`.ambient`), buka-tutup arti/catatan dengan `grid-template-rows 0fr → 1fr` (`.reveal`), masuk mode (`.mode-enter`), status kata berubah (`.pop`), kartu hafalan flip 3D + geser (`.flip`).
- Hanya `transform` dan `opacity` (plus `grid-template-rows` untuk `.reveal`) yang dianimasikan; `prefers-reduced-motion` mematikan semuanya dan meniadakan redup/flip.
- Pinyin mode Kata Baru: `<rt>` kata Hafal disembunyikan dengan `visibility: hidden` sehingga tinggi baris tidak berubah. Mode Mati sengaja merapatkan baris.
- Tanpa animasi berdenyut, tanpa teks berpendar, tanpa animasi berulang.

## Ikon

`lucide-react`, `strokeWidth={1.5}`, ukuran 16 (dalam tombol) atau 18 (transport). Ikon hanya bila membantu memindai; tombol utama tetap berlabel. Tombol ikon saja wajib `aria-label`. Emoji tidak dipakai sebagai ikon.

## Komponen dasar

shadcn/ui (Radix) di `src/components/ui/`, di-skin ulang lewat variabel di `src/styles.css`: `button`, `tabs`, `slider`, `dialog`, `alert-dialog`, `sheet`, `badge`, `tooltip`, `progress`, `scroll-area`, `popover`, `toggle-group`, `input`. Gunakan primitif ini sebelum membuat kontrol sendiri; aksi destruktif selalu lewat `AlertDialog`.

## Fokus & aksesibilitas

- `:focus-visible` = cincin 2 px `--accent-primary` dengan offset 2 px di atas permukaan.
- Seleksi teks memakai tint aksen; scrollbar tipis berwarna hairline.
- Kontras teks ≥ 4.5:1; status penguasaan tidak hanya dibedakan warna (Baru = garis titik, Belajar = latar).
