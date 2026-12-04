# CPNS Learning Center

Aplikasi pembelajaran CPNS. **Entry point utama kini aplikasi Next.js** — runtime Python telah dihapus pada Tahap 8 `migration.md` dengan persetujuan pengguna; rollback tersedia via git history. Kurikulum 90 hari terindeks dengan status paket `VALIDATED` (per `curriculum/manifest.json`); status global manifest tetap `DRAFT` dan konfigurasi jadwal/scoring masih menunggu verifikasi sumber resmi.

## Next.js (entry point utama)

Implementasi Next.js + React + TypeScript sesuai `migration.md`. Progres, profil, attempt, dan draft disimpan di perangkat: `localStorage` (mode web) atau `data/local/` (mode lokal).

```bash
npm install
npm run dev:web     # mode browser/Vercel — localStorage
npm run dev:local   # mode laptop — data/local/
npm run generate-content && node scripts/validate-content.mjs
npm run typecheck && npm run lint && npm test && npm run build
node scripts/browser_smoke_next.mjs   # smoke browser (perlu Chrome)
```

Halaman: `/` landing, `/mulai` onboarding, `/dashboard`, `/hari/[day]`, `/latihan/[day]`, `/review`, `/pengaturan`, `/tryout` (mini 30 soal/30 menit & real 110 soal/100 menit dari set canonical `curriculum/tryouts/` — katalog hanya menampilkan set `VALIDATED`). Scoring TS memiliki fixture paritas terhadap `core/scoring.py` (`scripts/scoring-parity.json`). Perintah tryout: `npm run generate-tryouts` (dari soal VALIDATED harian) dan `npm run validate-tryouts` (gate blueprint/unik/kunci/pembahasan).

Deploy Vercel: hubungkan repo, tanpa env var wajib — mode persistence default `browser`; `data/local/` dan `exports/` tidak masuk repo sehingga tidak ter-deploy.

## Test

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

## Status dan batasan

Sumber status resmi konten adalah `curriculum/manifest.json`: seluruh 90 paket hari terindeks berstatus `VALIDATED`, sedangkan status global manifest tetap `DRAFT`. Set tryout level 4–5 menunggu produksi konten; generator menambah set otomatis saat konten VALIDATED bertambah.

Konfigurasi jadwal dan scoring di `config/` masih `UNVERIFIED`; jangan digunakan sebagai aturan resmi.

## Verifikasi

```bash
node scripts/validate-content.mjs
npm run validate-tryouts
node scripts/browser_smoke_next.mjs
```

Smoke browser menjalankan Chrome headless. Jalankan dengan `CPNS_CHROME=/path/ke/chrome` bila letak Chrome berbeda.

## Catatan Git

File `.gitignore` mengabaikan `docs/` dan semua file `.md` selain `README.md`, serta `data/local/`, `exports/`, `public/content/`, dan `src/content/generated/`. Hanya `README.md` yang dilacak Git di antara file markdown.

## API penyimpanan lokal

- `GET /api/status` melaporkan kesiapan direktori penyimpanan melalui `features.durableWrites`. Direktori dibuat saat penulisan pertama. Storage write memerlukan filesystem POSIX dengan dukungan hard link dan operasi relatif terhadap descriptor direktori.
- `GET /api/storage/session` mengembalikan `token` sesi server lokal. Kirim token lewat header `X-CPNS-Session` pada setiap permintaan tulis. API write aktif pada loopback dan memeriksa `Host` serta `Origin` jika dikirim. Ambil token baru setelah server dimulai ulang.
- `POST /api/storage` menerima `Content-Type: application/json` dengan body UTF-8 maksimal 1 MiB. Bentuknya `{"pathKey":"progress","payload":{"day":1}}`. Lihat [schema permintaan](schemas/storage-request.schema.json) untuk field yang diperlukan pada attempt dan review.
- Key `progress` dan `draft` mengganti snapshot masing-masing di `data/local/progress.json` dan `data/local/draft.json`. Key `attempt` dan `review` membuat satu file JSON per ID di `data/local/attempts/` dan `data/local/reviews/`. Pengiriman ulang ID yang sama mendapat `409`.
- Respons sukses berisi `{"saved":true}` dengan status `200` untuk snapshot atau `201` untuk record baru. Error mengembalikan kode JSON lewat field `error`.
