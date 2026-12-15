# Teh Sore — brief untuk minta saran

> **Cara pakai:** salin seluruh file ini ke Gemini dan ChatGPT (percakapan terpisah). Bagian "Permintaan" di bawah sudah berisi pertanyaannya.

---

## Permintaan

Saya membangun aplikasi web pribadi untuk belajar bahasa Mandarin dari video YouTube dan podcast. Di bawah ini ada ringkasan stack, arsitektur, dan fiturnya. Tolong beri saran yang **spesifik dan bisa langsung dikerjakan**, bukan saran umum. Jawab dalam bahasa Indonesia.

1. **Fitur belajar.** Untuk pelajar Mandarin level menengah-bawah (HSK 2–3), fitur apa yang paling berdampak tapi belum ada? Bandingkan dengan Readlang, Migaku, Language Reactor, LingQ, Du Chinese, dan Pleco. Urutkan 5 teratas berdasarkan dampak dibanding usaha.
2. **Metode belajar.** Apakah alurnya (dengar → baca → dikte → bank kata dengan Leitner) sudah sesuai riset akuisisi bahasa (comprehensible input, shadowing, spaced repetition)? Apa yang kurang atau salah urutan?
3. **UX.** Bagian mana yang kemungkinan membingungkan atau terlalu banyak kontrol? Apa yang sebaiknya disembunyikan, digabung, atau dibuang?
4. **Arsitektur dan teknis.** Ada risiko apa di desain ini, misalnya:
   - batasan YouTube IFrame API
   - IndexedDB hilang saat browser dibersihkan
   - akurasi sinkron
   - ukuran bundel 562 KB
   - Web Speech API yang suaranya berbeda di tiap perangkat

   Apa yang sebaiknya diubah sebelum fitur bertambah?
5. **Alur pembuatan pelajaran.** Saat ini transkrip diubah ke JSON lewat Gemini secara manual (salin-tempel). Bagaimana membuatnya lebih cepat dan akurat **tanpa server dan tanpa mengirim data otomatis**? Pertimbangkan juga cara memverifikasi pinyin dan arti per kata buatan AI agar tidak salah.
6. **Prioritas roadmap.** Dari daftar "Belum dikerjakan" di bawah, mana yang sebaiknya didahulukan, dan apa yang belum terpikir?

Batasan tetap: pengguna tunggal, **100% lokal di browser** (tanpa backend, tanpa login, tanpa analitik), hosting statis, UI bahasa Indonesia.

---

## 1. Produk

- **Pengguna:** satu orang, penutur bahasa Indonesia, Mandarin menengah-bawah. Dipakai di laptop dan HP.
- **Ide inti:** video YouTube, file audio/video, atau suara mesin (TTS) diputar bersama transkrip yang tersinkron. Tiap kalimat berisi:
  - hanzi
  - pinyin bernada
  - arti per kata
  - terjemahan Indonesia
  - catatan tata bahasa (opsional)
- **Sumber konten:**
  - transkrip podcast atau YouTube (contoh: podcast 茶歇中文 *chá xiē zhōngwén*, 69 kalimat, 29 menit)
  - 5 episode bawaan yang dibacakan TTS

## 2. Tech stack

| Lapisan | Pilihan |
| --- | --- |
| Build | Vite 8 |
| UI | React 19, TypeScript 7 (strict) |
| Styling | Tailwind CSS v4, shadcn/ui (Radix), lucide-react, tw-animate-css |
| Font | Self-hosted via @fontsource-variable: Plus Jakarta Sans (UI), Noto Serif SC (hanzi), JetBrains Mono (angka) |
| State | zustand (pengaturan di-persist ke localStorage) |
| Penyimpanan | IndexedDB lewat `idb` |
| Validasi | zod (impor JSON) |
| Test | vitest: 125 unit test untuk logika murni; belum ada test komponen/E2E |
| Media | YouTube IFrame API, `<audio>`/`<video>`, Web Speech API (`speechSynthesis`) |
| Hosting | Cloudflare Pages (statis) |
| Ukuran | ±5.000 baris TS/TSX (di luar komponen shadcn); bundel JS 562 KB (178 KB gzip) |

## 3. Arsitektur

### Aliran data

```
Transkrip (YouTube / podcast / audio)
  → Gemini dengan prompt baku (manual, salin-tempel)
  → JSON pelajaran
  → Impor: extractJson → normalizeLesson (zod) → IndexedDB
  → openLesson (finishLines: isi detik selesai, tandai timestamp mundur)
  → MediaPanel membuat adapter sesuai sumber (YouTube / file / TTS)
  → engine.attach(adapter)
  → engine menulis index & playing ke store
  → komponen merender
```

### Lapisan

```
src/lib/        logika murni tanpa React, semuanya diuji
  lesson/       parse (impor + validasi), blocks (kartu per kalimat/paragraf), builtin
  subtitle.ts   baca SRT/VTT/transkrip YouTube + cocokkan ke kalimat (LCS)
  grade.ts      penilaian dikte (LCS per huruf → per kata)
  vocab.ts      bank kata, Leitner, ekspor CSV
  mastery.ts    status kata Baru/Belajar/Hafal, mode pinyin
  stats.ts      progres, akurasi
  db.ts         IndexedDB + cadangan
  tts.ts        Web Speech API
src/player/     bukan React
  types.ts      MediaAdapter: play/pause/seek/time/duration/setRate/destroy
  youtube.ts    adapter YouTube IFrame
  media.ts      adapter <audio>/<video>
  sync.ts       locate() (pencarian biner), effective(), isControlled()
  engine.ts     PlaybackEngine singleton, tick 100 ms
src/store/      zustand: settings (persist), app (pustaka, pelajaran aktif, indeks, bank kata, panel)
src/components/ React + shadcn
src/hooks/      pintasan keyboard
```

### Keputusan desain penting

- **Satu format pelajaran (JSON v1)** untuk semua sumber. Aplikasi hanya membaca satu bentuk data.
- **Satu antarmuka media (`MediaAdapter`)** untuk tiga sumber. Sumber bisa diganti per pelajaran, misalnya pelajaran YouTube diputar dengan TTS.
- **Engine di luar React.** Komponen hanya memanggil `engine.*`; engine membaca store lewat `getState()`.
- **Dua mode sinkron:**
  - *Mengikuti:* indeks kalimat mengikuti waktu video lewat pencarian biner pada `s`.
  - *Terkendali:* engine memutuskan pindah kalimat di `e`. Aktif saat mode Tulis, Loop, ulang lebih dari 1× atau jeda lebih dari 0 (hanya di Dengar), atau berhenti tiap kalimat (hanya di Baca).
- **Pengaturan berlaku per mode** (`effective()`), supaya pengaturan yang tidak terlihat tidak memengaruhi mode lain.
- **Arti kata hanya dari data pelajaran** (field `w`). Tidak ada kamus atau tokenizer.
- **Data:** IndexedDB dengan store `lessons`, `media` (blob), `progress`, `vocab`, `mastery` (DB versi 3). Cadangan diekspor/diimpor sebagai satu file JSON (tanpa media).

### Format pelajaran (ringkas)

```json
{
  "v": 1,
  "title": "…",
  "level": "HSK3",
  "summary": "…",
  "source": { "type": "youtube", "url": "https://…" },
  "lines": [
    {
      "s": 3.2, "e": 7.9, "group": 0,
      "zh": "上个星期，我和同事去了一家工厂。",
      "py": "shàng ge xīngqī, wǒ hé tóngshì qù le yì jiā gōngchǎng.",
      "tr": "Minggu lalu saya dan rekan kerja pergi ke sebuah pabrik.",
      "w": [["上","shàng","lalu"], ["个","ge","(kata bantu)"], ["，"], …],
      "note": "opsional"
    }
  ]
}
```

Aturan validasi:
- Gabungan hanzi di `w` harus sama dengan `zh`; kalau tidak, kalimat ditandai dan arti per kata disembunyikan.
- Timestamp mundur ditandai.
- `group` menggabungkan kalimat menjadi satu paragraf.
- Bagian lanjutan dengan judul sama digabung.

## 4. Fitur yang sudah ada

### Tata letak

- **App bar** (52 px) berisi:
  - Pustaka, judul, dan persentase progres
  - pilihan mode Dengar / Baca / Tulis
  - pinyin Mati / Kata Baru / Semua
  - Kosakata (badge kata jatuh tempo)
  - Impor
- **Ruang kerja dua kolom 65/35.** Kolom kanan sticky: viewport media 16:9 (bisa "Audio saja") dan **Inspektur Kata**. Di bawah 1024 px, kolom kanan menjadi drawer.
- **Dock bawah:**
  - sumber suara
  - mundur 5 detik / putar / maju 5 detik
  - timeline (detik, atau nomor kalimat untuk TTS)
  - kecepatan 0,75–1,25
  - Loop Kalimat
  - Auto-Scroll

### Mode Baca

- Transkrip per kalimat atau per paragraf.
- Hover kata menampilkan pinyin dan arti. Klik kata membuka Inspektur Kata.
- Tiap blok punya tombol putar (dengan jam mulai), TTS, dan arti. Ada juga tombol "Semua Arti".
- Pengaturan sinkron: berhenti tiap kalimat, dan geser timestamp global ±0,1 detik.

### Mode Dengar

- Panggung tengah: satu kalimat besar, kalimat sebelum dan sesudah tampil samar, arti bisa dibuka.
- Pengaturan: ulang 1–3×, jeda 0–5 detik, bacakan arti (TTS bahasa Indonesia), lanjut otomatis ke pelajaran berikutnya.

### Mode Tulis (dikte)

- Satu kalimat diputar lalu berhenti otomatis.
- Jawaban bisa pinyin (nada diabaikan, ü = v) atau hanzi.
- Penilaian LCS dengan diff per huruf: hijau benar, merah salah.
- Ada petunjuk bertahap, tombol lewati, akurasi sesi, dan jumlah kalimat dengan skor 80% ke atas.

### Kata dan kosakata

- **Status kata Baru / Belajar / Hafal**, disimpan per hanzi:
  - Baru: garis bawah titik merah
  - Belajar: latar kuning
  - Hafal: polos
  - Perubahan berlaku di semua kemunculan kata.
- **Pinyin "Kata Baru"** hanya menampilkan pinyin untuk kata yang belum Hafal.
- **Inspektur Kata:**
  - hanzi besar, pinyin, arti
  - kalimat asal yang bisa diputar
  - tombol lafalkan (TTS)
  - status 3 tingkat
  - Simpan ke Bank Kata
- **Bank Kata:**
  - Ulasan Hari Ini: flashcard Leitner 1/3/7/14/30 hari, tombol Ulangi/Ingat, latihan bebas bila tidak ada kata jatuh tempo.
  - Semua Kosakata: cari (pinyin tanpa nada), saring status, lompat ke kalimat asal, ekspor CSV UTF-8 untuk Anki.

### Konten dan data

- **Impor:**
  - JSON (tempel atau file; ada tombol salin prompt Gemini)
  - link YouTube
  - file audio/video lokal (disimpan sebagai blob)
- **Sinkronkan dari subtitle:**
  - Tempel teks panel "Tampilkan transkrip" YouTube, atau file .srt/.vtt.
  - Huruf subtitle diberi waktu (dibagi rata per potongan). Tiap kalimat dicari berurutan dengan LCS, lalu `s`/`e` diisi.
  - Ada pratinjau sebelum dipasang: jumlah cocok, persentase huruf, dan daftar kalimat yang tidak ketemu.
  - Intro yang tidak ada di pelajaran dilewati.
- **Pustaka:** progres per pelajaran, unduh JSON, hapus (dengan konfirmasi), ekspor dan pulihkan cadangan.

### Pintasan dan aksesibilitas

- Pintasan: Spasi (putar/jeda), ←/→ (kalimat), R (ulang), T (arti), 1/2/3 (status kata), S (simpan kata), Esc.
- Aksesibilitas: `aria-label` pada tombol ikon, target minimal 40 px, fokus terlihat, `prefers-reduced-motion`.

### Desain visual

- Latar hangat #FAF9F6, tinta #111, satu aksen vermilion #D93829. Tanpa gradien dan glow.
- Hanzi memakai font serif.
- Angka memakai font mono tabular.
- Animasi 180 ms.

## 5. Belum dikerjakan

- **Antrean "ulangi":** kalimat dikte dengan skor di bawah 80% dilatih lagi. Ditambah mode ketat nada (pinyin harus benar nadanya).
- **Editor sinkron manual:** tap-to-sync (tekan Spasi di awal tiap kalimat) untuk audio tanpa subtitle, dan geser ±0,1 detik per kalimat.
- **PWA:** bisa dipasang di HP, jalan offline, kontrol di layar kunci (Media Session API).
- **Kenyamanan di HP:**
  - keyboard HP menutupi hasil dikte;
  - drawer menutupi dock.
- **Teknis lainnya:** code-splitting dialog, test komponen/E2E, migrasi status kata lama di Bank Kata.

## 6. Batasan yang diketahui

- Transkrip YouTube tidak bisa diambil otomatis dari browser (CORS, dan API resmi hanya untuk pemilik video), jadi harus disalin manual.
- Video yang mematikan embed (error 101/150) tidak bisa diputar; solusinya memakai file audio.
- Di HP, YouTube berhenti saat layar terkunci.
- Suara Web Speech API berbeda-beda per perangkat; ada perangkat tanpa suara zh-CN.
- Subtitle beraksara tradisional tidak cocok dengan pelajaran beraksara sederhana.
- Data hanya ada di satu browser. Sinkron antarperangkat hanya lewat file cadangan manual.
- Pinyin dan arti per kata buatan Gemini belum diverifikasi; kesalahan AI masuk apa adanya.
