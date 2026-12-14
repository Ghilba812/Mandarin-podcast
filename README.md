# Teh Sore 听 · 读 · 写

Pemutar transkrip Mandarin: dengar, baca, dan tulis bersama video YouTube, file audio/video, atau suara mesin.

## Mulai

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:5173.

## Alur pakai

1. Salin transkrip video (YouTube: ⋯ → Tampilkan transkrip) atau unggah audio ke Google AI Studio.
2. Tempel ke Gemini bersama prompt dari panel **Impor** (tombol "Salin prompt").
3. Tempel JSON hasilnya ke panel **Impor**, isi kolom **Link YouTube**, lalu klik Impor.
4. Pilih mode: **Dengar** (pasif), **Baca** (ikuti teks, ketuk kata untuk arti), atau **Tulis** (dikte).

## Deploy ke Cloudflare Pages

```bash
npx wrangler login     # sekali saja
npm run deploy
```

Atau tanpa CLI: `npm run build`, lalu unggah isi folder `dist/` lewat dashboard Cloudflare → Workers & Pages → Create → Pages → Upload assets.

## Dokumentasi

- `CLAUDE.md` — ringkasan untuk Claude Code (struktur, aturan, tahapan)
- `docs/architecture.md` — arsitektur lengkap
- `docs/lesson-format.md` — format JSON pelajaran
- `docs/gemini-prompt.md` — prompt Gemini
