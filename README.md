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

Deploy Vercel: **sudah live di [90 Langkah CPNS 2026](https://90-langkah-cpns-2026.vercel.app/)** (deploy CLI, target production, smoke penuh LULUS). Perubahan berikutnya: push ke `main` → deploy ulang via `npx vercel --prod --yes` (project sudah di-link), atau hubungkan GitHub di dashboard Vercel untuk auto-deploy.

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

## Catatan Git

File `.gitignore` mengabaikan `docs/` dan semua file `.md` selain `README.md` (materi `lesson.md` tetap dilacak), serta `data/local/`, `exports/`, `public/content/`, `src/content/generated/`, dan folder kerja `.superpowers/`.

## Credit

Dibuat dan dikelola oleh Abdullah Romli Mubarrok.

- Email: [abdullahromli11@gmail.com](mailto:abdullahromli11@gmail.com)
- GitHub: [github.com/adul11s](https://github.com/adul11s/)
- LinkedIn: [linkedin.com/in/abdullah-romli-mubarrok](https://www.linkedin.com/in/abdullah-romli-mubarrok/)
