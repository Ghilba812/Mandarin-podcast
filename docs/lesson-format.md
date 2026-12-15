# Format JSON pelajaran (v1)

Satu file = satu pelajaran. Validasi ada di `src/lib/lesson/parse.ts`.

| Field | Wajib | Isi |
| --- | --- | --- |
| `v` | tidak | Versi format, `1` |
| `title` | ya | Judul. Bagian lanjutan dengan judul sama digabung saat impor |
| `source.type` | ya | `youtube`, `file`, atau `tts` (kosong → `youtube`) |
| `source.url` | untuk youtube | Link YouTube; bisa ditimpa kolom Link YouTube saat impor |
| `source.name` | tidak | Nama file audio/video untuk `file` |
| `level` | tidak | Misalnya `HSK3` |
| `summary` | tidak | Ringkasan bahasa Indonesia |
| `lines[].s` | ya* | Detik mulai: angka, `"12.4"`, atau `"1:05"` |
| `lines[].e` | tidak | Detik selesai; kosong → `s` kalimat berikutnya |
| `lines[].zh` | ya | Kalimat hanzi |
| `lines[].py` | ya | Pinyin bernada, dipisah per kata |
| `lines[].tr` | ya | Terjemahan bahasa Indonesia |
| `lines[].w` | ya | Kata: `[hanzi, pinyin, arti]`; tanda baca `["，"]` |
| `lines[].note` | tidak | Catatan tata bahasa/ungkapan |
| `lines[].group` | tidak | Nomor paragraf (0, 1, 2, …). Kalimat berurutan dengan nomor sama digabung jadi satu kartu di tampilan **Per paragraf** |

| `reviewed` | tidak | **Diisi aplikasi**, bukan oleh Gemini: `true` setelah kamu menandai isi pelajaran sudah diperiksa. Tidak perlu ada di JSON impor |

\* Boleh `null` untuk TTS atau transkrip tanpa timestamp (teks tidak ikut bergerak).

## Aturan validasi

1. Gabungan hanzi di `w` harus sama dengan `zh` (spasi dan tanda baca diabaikan). Kalau beda, kalimat ditandai `!` dan arti per kata tidak ditampilkan.
2. Timestamp yang mundur ditandai `!`.
3. `group` boleh angka atau teks angka (`"2"`); selain itu diabaikan. Kalimat tanpa `group` tetap satu kartu sendiri. Bagian lanjutan meneruskan nomor paragraf, tidak mulai dari 0 lagi.
4. Teks tempelan boleh mengandung ```json, kalimat pembuka, atau "LANJUT" dari Gemini; semuanya dibuang otomatis.

## Contoh

Lihat `samples/contoh-youtube.json`.
