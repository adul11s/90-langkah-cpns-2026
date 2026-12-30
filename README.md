# CPNS Learning Center

Aplikasi belajar CPNS 90 hari berbasis Next.js, React, dan TypeScript. Project ini dirancang **offline-first**: setiap pengguna memiliki progress sendiri tanpa akun atau database.

**Demo publik:** [90 Langkah CPNS 2026](https://90-langkah-cpns-2026.vercel.app/)

**Dokumentasi arsitektur:** [ARCHITECTURE.md](./ARCHITECTURE.md)

**Audit sumber historis:** [references/verification/historical-skd-skb.md](./references/verification/historical-skd-skb.md)

## Kenapa project ini menarik?

- Kurikulum belajar 90 hari dengan materi, latihan, review, dan tryout SKD.
- Scoring TypeScript memiliki fixture parity terhadap implementasi Python sebelumnya.
- Progress browser disimpan per pengguna di `localStorage`, tanpa server-side user data.
- Mode lokal menyimpan data ke filesystem repo untuk penggunaan pribadi/offline.
- Export/import JSON tervalidasi untuk backup dan pemulihan progress.
- Attempt bersifat append-only agar hasil historis tidak tertimpa.
- Test suite mencakup scoring, persistence, import/export, migration, dan filesystem safety.

## Arsitektur singkat

```text
Landing → Onboarding → Dashboard → Materi / Latihan / Tryout / Review
                              ↓
                    React Context + Reducer
                              ↓
                    PersistenceAdapter
                    ┌─────────┴─────────┐
             Browser/Vercel        Laptop lokal
             localStorage          /api/local/state
                                  → data/local/
```

Pada deployment Vercel, data hanya berada di browser pengguna. Pada mode laptop, route filesystem hanya diaktifkan saat mode `filesystem`, server dibind ke `127.0.0.1`, dan request non-loopback atau origin asing ditolak.

## Fitur utama

- Landing page dengan peta tiga fase belajar.
- Onboarding username, target nilai, kementerian, dan posisi.
- Dashboard progress hari 1–90.
- Jalur Cepat SKD (`/jalur-cepat`): jadwal yang menyesuaikan sisa hari menuju tanggal ujian.
- Materi harian dari `curriculum/`. Hari 1–60 untuk SKD; Hari 26, 39–41, 44, dan 61–90 adalah SKB jabatan kebijakan.
- Latihan `guided`, `independent`, dan `diagnostic`.
- Tryout SKD mini dan real: 10 set menurut kisi-kisi KepmenPANRB 674/2026, termasuk penalaran induktif dan figural bergambar.
- Penilaian ambang batas untuk kebutuhan umum dan khusus pada tryout penuh.
- Timer, autosave draft, scoring, hasil, dan review kelemahan.
- Export/import backup JSON dan reset data dengan konfirmasi.

## Menjalankan project

```bash
npm install
npm run dev:web       # simulasi Vercel: localStorage
npm run dev:local     # laptop: filesystem, bind 127.0.0.1
npm run build
npm run start:local   # jalankan build lokal di 127.0.0.1
```

Buka `http://localhost:3000` setelah server berjalan.

## Testing dan validasi

```bash
npm run typecheck
npm run lint
npm test
npm run build
node scripts/validate-content.mjs
npm run validate-tryouts
```

Smoke browser membutuhkan Chrome:

```bash
node scripts/browser_smoke_next.mjs
```

## Data, backup, dan recovery

Mode browser menyimpan satu snapshot versioned pada key `cpns.state.v1`. Jika format berubah, registry migration memproses schema lama secara berurutan dan menolak schema masa depan yang belum dipahami.

Import backup memeriksa schema, manifest, ukuran file, duplikasi, ID, dan struktur setiap record sebelum merge. Jika persistence gagal, UI tidak menganggap import berhasil. Untuk penggunaan lokal, atomicity dijamin per file; penyimpanan beberapa file belum menjadi satu transaksi multi-file. Gunakan export backup sebelum reset atau perubahan besar.

## Status konten

Sumber status konten adalah `curriculum/manifest.json`. Aturan SKD (jumlah soal, durasi, bobot, ambang batas) berstatus `VERIFIED` dari `references/2026kepmenpanrb674.pdf`. Jadwal dan bobot integrasi SKD–SKB masih `UNVERIFIED` karena naskah resminya belum diperiksa langsung.

Status `VALIDATED` pada soal berarti lolos pemeriksaan otomatis dan penyusunan internal, bukan pengesahan BKN atau PANRB. Bobot TKP adalah penilaian penyusun.

Keterbatasan yang diketahui: latihan SKB Hari 41, 44, dan 71–90 masih mengulang lima soal per hari, dan kunci sebagian besar soal SKB masih opsi terpanjang.

### Membuat ulang latihan dan tryout

```bash
npm run generate-tryouts    # merakit TIU, latihan Hari 19/21/42–59, dan 10 set tryout
node scripts/generate-manifest.mjs
npm run validate-tryouts
```

## Struktur penting

```text
src/app/                  routing Next.js
src/components/           UI React
src/domain/               scoring, progress, tryout, review
src/state/                reducer, adapter, migration, persistence
src/server/               filesystem storage lokal
curriculum/               materi dan bank soal
tests/ts/                 automated tests Vitest
```

## Kredit

Dibuat dan dikelola oleh Abdullah Romli Mubarrok.

- Email: [abdullahromli11@gmail.com](mailto:abdullahromli11@gmail.com)
- GitHub: [github.com/adul11s](https://github.com/adul11s/)
- LinkedIn: [linkedin.com/in/abdullah-romli-mubarrok](https://linkedin.com/in/abdullah-romli-mubarrok/)
