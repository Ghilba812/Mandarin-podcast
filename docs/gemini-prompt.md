# Prompt Gemini

Dipakai di panel Impor (tombol "Salin prompt"). Sumber kode: `src/lib/prompt.ts`; ubah keduanya bersamaan.

## Cara dapat transkrip

| Kondisi | Cara dapat transkrip | Timestamp |
| --- | --- | --- |
| Video YouTube punya subtitle | ⋯ → Tampilkan transkrip, salin semua | Ada |
| Podcast punya transkrip di web | Salin teks dari halaman | Biasanya tidak ada |
| Tidak ada transkrip | Unggah audio ke Google AI Studio, minta transkrip bertimestamp | Ada, per kalimat |
| Audio di NotebookLM | Minta transkrip | Sering tidak tepat |

Untuk audio di AI Studio, ganti kalimat pertama prompt dengan: "Dengarkan audio terlampir, tulis transkrip bahasa Mandarin-nya, lalu ubah menjadi JSON…" dan pakai `source.type` `file`.

Video 10 menit ≈ 120–180 kalimat, jadi butuh 2–3 bagian (maksimal 60 kalimat per bagian agar JSON tidak terpotong).

## Prompt

```text
Ubah transkrip bahasa Mandarin di bawah menjadi JSON dengan format persis seperti ini, tanpa teks lain di luar JSON:

{"v":1,"title":"...","source":{"type":"youtube","url":"<LINK, boleh dikosongkan>"},"level":"HSKx","summary":"...","lines":[{"s":0.0,"e":0.0,"zh":"...","py":"...","tr":"...","group":0,"w":[["hanzi","pinyin","arti"]],"note":"..."}]}

Aturan:
1. Satu objek lines = satu kalimat utuh. Gabungkan baris subtitle yang terpotong; pecah baris yang berisi lebih dari satu kalimat.
2. s dan e = detik (angka desimal) dari timestamp transkrip. Ubah 1:05 menjadi 65. Jika tidak ada timestamp, tulis s dan e sebagai null.
3. zh = hanzi sederhana (简体). Betulkan salah ketik yang jelas, jangan ubah isi.
4. py = pinyin dengan tanda nada, dipisah per kata.
5. tr = terjemahan bahasa Indonesia yang wajar, bukan kata per kata.
6. w = pecahan kata. Gabungan hanzi semua elemen w harus sama persis dengan zh. Tanda baca ditulis sebagai elemen satu isi, contoh ["，"]. Arti dalam bahasa Indonesia, singkat; partikel ditulis dalam kurung, contoh (sudah).
7. note hanya diisi untuk ungkapan atau pola tata bahasa penting; kalau tidak ada, hapus field note.
8. group = nomor paragraf, mulai 0. Kalimat yang membahas satu pokok/topik yang sama diberi nomor sama (biasanya 3-8 kalimat per paragraf); naikkan nomornya saat topik berganti.
9. summary = 2-4 kalimat bahasa Indonesia. level = perkiraan HSK.
10. Jika transkrip panjang, kerjakan maksimal 60 kalimat, lalu tulis "LANJUT" agar saya minta bagian berikutnya dengan title yang sama. Di bagian berikutnya, lanjutkan nomor group dari bagian sebelumnya.

Transkrip:
<TEMPEL DI SINI>
```
