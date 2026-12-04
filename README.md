# CPNS Learning Center

Aplikasi pembelajaran CPNS lokal dan offline. Alur belajar dasar tersedia; pengisian kurikulum P3 masih berlangsung.

## Next.js (jalur baru)

Implementasi Next.js + React + TypeScript sesuai `migration.md`. Progres, profil, attempt, dan draft disimpan di perangkat: `localStorage` (mode web) atau `data/local/` (mode lokal).

```bash
npm install
npm run dev:web     # mode browser/Vercel — localStorage
npm run dev:local   # mode laptop — data/local/
npm run generate-content && node scripts/validate-content.mjs
npm run typecheck && npm run lint && npm test && npm run build
node scripts/browser_smoke_next.mjs   # smoke browser (perlu Chrome)
```

Halaman: `/` landing, `/mulai` onboarding, `/dashboard`, `/hari/[day]`, `/latihan/[day]`, `/review`, `/pengaturan`. Scoring TS memiliki fixture paritas terhadap `core/scoring.py` (`scripts/scoring-parity.json`).

Deploy Vercel: hubungkan repo, tanpa env var wajib — mode persistence default `browser`; `data/local/` dan `exports/` tidak masuk repo sehingga tidak ter-deploy.

## Menjalankan (jalur Python lama)

Pastikan Python 3 tersedia, lalu jalankan:

```bash
python3 server.py
```

Buka [http://127.0.0.1:8765](http://127.0.0.1:8765). Tekan `Ctrl+C` untuk menghentikan server.

Konfigurasi opsional:

```bash
CPNS_HOST=127.0.0.1 CPNS_PORT=8765 python3 server.py
```

## Test

```bash
python3 -m unittest discover -s tests -v
```

## Status dan batasan

Server, dashboard, perpustakaan, pembaca materi Hari 1–7 dan 61–65, evaluasi harian, diagnostik, scoring, ekspor, review, absensi, analisis, dan backup tersedia. Paket Hari 3–7 dan 61–65 berstatus `DRAFT`: materi dan latihannya bisa dipelajari, tetapi review semantik soal belum final. Hari 8–60 dan 66–90 belum terindeks sebagai materi siap belajar. Tryout CAT penuh menunggu bank soal khusus yang cukup dan telah divalidasi.

Konfigurasi jadwal dan scoring di `config/` masih `UNVERIFIED`; jangan digunakan sebagai aturan resmi.

## Verifikasi

```bash
python3 scripts/validate_content.py
python3 -m unittest discover -s tests -v
node scripts/browser_smoke.mjs
```

Smoke browser menjalankan Chrome headless dengan data peserta sementara. Jalankan dengan `CPNS_CHROME=/path/ke/chrome` bila letak Chrome berbeda.

Hasil peserta tersimpan dalam `data/local/`, laporan dalam `exports/`. Kedua folder diabaikan oleh Git. Gunakan menu Laporan & backup untuk mengekspor dan memeriksa arsip sebelum restore.

## Catatan Git

File `.gitignore` mengabaikan `docs/` dan semua file `.md` selain `README.md`, serta `data/local/`, `exports/`, dan artefak Python (`__pycache__/`, `*.pyc`). Hanya `README.md` yang dilacak Git di antara file markdown.

## API penyimpanan lokal

- `GET /api/status` melaporkan kesiapan direktori penyimpanan melalui `features.durableWrites`. Direktori dibuat saat penulisan pertama. Storage write memerlukan filesystem POSIX dengan dukungan hard link dan operasi relatif terhadap descriptor direktori.
- `GET /api/storage/session` mengembalikan `token` sesi server lokal. Kirim token lewat header `X-CPNS-Session` pada setiap permintaan tulis. API write aktif pada loopback dan memeriksa `Host` serta `Origin` jika dikirim. Ambil token baru setelah server dimulai ulang.
- `POST /api/storage` menerima `Content-Type: application/json` dengan body UTF-8 maksimal 1 MiB. Bentuknya `{"pathKey":"progress","payload":{"day":1}}`. Lihat [schema permintaan](schemas/storage-request.schema.json) untuk field yang diperlukan pada attempt dan review.
- Key `progress` dan `draft` mengganti snapshot masing-masing di `data/local/progress.json` dan `data/local/draft.json`. Key `attempt` dan `review` membuat satu file JSON per ID di `data/local/attempts/` dan `data/local/reviews/`. Pengiriman ulang ID yang sama mendapat `409`.
- Respons sukses berisi `{"saved":true}` dengan status `200` untuk snapshot atau `201` untuk record baru. Error mengembalikan kode JSON lewat field `error`.
