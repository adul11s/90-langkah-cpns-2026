# CPNS Learning Center — Architecture

## Ringkasan

CPNS Learning Center memakai pendekatan **local-first**: profil, progress, draft latihan, dan attempt disimpan di perangkat pengguna. Aplikasi tidak membutuhkan akun, database, atau API eksternal untuk fungsi belajar inti.

Demo publik: [90 Langkah CPNS 2026](https://90-langkah-cpns-2026.vercel.app/)

## Mengapa local-first?

Local-first cocok dengan karakter aplikasi ini:

- pengguna dapat belajar tanpa membuat akun;
- progress setiap pengguna terisolasi di browser/perangkatnya;
- data latihan bersifat personal dan tidak perlu dikirim ke server;
- deployment Vercel tetap sederhana karena tidak membutuhkan database;
- fitur inti tetap dapat berjalan tanpa koneksi setelah asset aplikasi tersedia.

Trade-off-nya adalah progress tidak otomatis tersinkron antar perangkat, kehilangan storage browser dapat menghapus data, dan pemulihan harus dilakukan melalui backup JSON. Karena itu halaman pengaturan menyediakan export/import dan aplikasi menampilkan status data yang rusak saat hydration.

## Alur data

```text
UI component
    ↓ useApp()
AppProvider + reducer
    ↓ PersistenceAdapter
┌───────────────────────────────┐
│ browser mode                  │
│ localStorage: cpns.state.v1  │
└───────────────────────────────┘
                atau
┌──────────────────────────────────────────┐
│ local mode                               │
│ /api/local/state → data/local/*.json     │
└──────────────────────────────────────────┘
```

Komponen UI tidak membaca `localStorage` atau filesystem secara langsung. `AppProvider` memilih adapter berdasarkan `NEXT_PUBLIC_CPNS_PERSISTENCE_MODE`; default aman adalah browser. Mode lokal dibind ke `127.0.0.1`; route juga memvalidasi Host loopback dan Origin same-origin sebelum menyentuh filesystem.

## Storage adapter

Kontrak bersama berada di `src/state/persistence.ts` dan diimplementasikan oleh:

- `BrowserStorageAdapter`: menyimpan satu snapshot versioned pada key `cpns.state.v1`.
- `FileStorageAdapter`: menyimpan section dan koleksi ke `data/local/` melalui route lokal.

Keduanya memiliki operasi `load`, `loadDetailed`, `save`, `addAttempt`, `saveDraft`, `deleteDraft`, dan `reset`. Attempt bersifat append-only dan tidak ditimpa ketika `attemptId` sama.

### Browser snapshot

Format utamanya:

```json
{
  "schemaVersion": 1,
  "state": {
    "profile": null,
    "progress": null,
    "attempts": [],
    "drafts": []
  }
}
```

Satu snapshot mengurangi risiko partial write dibanding menulis empat key secara terpisah. Jika `setItem` gagal, exception dikembalikan ke caller dan snapshot sebelumnya tidak dianggap tergantikan. Kegagalan storage tidak disembunyikan.

## Export/import

Export membuat backup JSON dengan:

- `schemaVersion` backup;
- manifest `createdAt` dan `recordCount`;
- record terpisah untuk profile, progress, attempt, dan draft.

Saat import, aplikasi memeriksa ukuran file, schema version, manifest, duplicate record, jenis record, ID, serta struktur data tiap record. Strategi default adalah `merge`:

1. backup dihitung sebagai state baru secara pure function;
2. record identik dihitung sebagai duplicate;
3. konflik tidak menimpa record lokal;
4. attempt lama tetap immutable;
5. state baru dipersist terlebih dahulu;
6. React state baru di-commit hanya setelah persistence berhasil.

Record yang rusak dilaporkan dan tidak ikut dimasukkan. Import replace tersedia di domain function untuk kebutuhan internal, tetapi bukan pilihan default UI karena lebih berisiko terhadap data lokal.

## Migration dan failure handling

`src/state/migrations.ts` memiliki registry migrasi berdasarkan `schemaVersion`. Snapshot versi lama diproses berurutan sampai `CURRENT_STATE_SCHEMA_VERSION`; versi masa depan ditolak agar aplikasi tidak menulis ulang format yang belum dipahami.

Failure handling utama:

- JSON corrupt: record/snapshot ditolak dengan diagnostics, bukan membuat hydration melempar error;
- quota error: promise `save` gagal dan UI tidak melakukan commit state baru;
- filesystem write: file ditulis melalui temporary file lalu `rename` secara atomic per file;
- path traversal/symlink: ID, section, dan direktori divalidasi di adapter lokal;
- local API exposure: Host non-loopback dan Origin asing ditolak dengan `403`;
- attempt duplicate: record lama dipertahankan;
- reset: memerlukan aksi eksplisit pengguna.

Batasan yang disengaja: filesystem mode belum memiliki transaksi multi-file penuh. Atomicity terkuat ada pada setiap file; mode public Vercel memakai satu snapshot browser.

## Trade-off dibanding backend/database tradisional

| Aspek | Local-first | Backend/database tradisional |
|---|---|---|
| Setup deploy | Ringan, tanpa database | Membutuhkan database, auth, dan konfigurasi server |
| Privasi | Data belajar tetap di perangkat | Data tersimpan di server |
| Multi-device | Tidak otomatis sinkron | Mudah disinkronkan setelah login |
| Recovery | Export/import manual | Backup dan recovery dapat dikelola server |
| Skalabilitas data | Terbatas storage browser/perangkat | Lebih cocok untuk data besar dan banyak pengguna |
| Offline | Sangat baik untuk state lokal | Membutuhkan cache/sync tambahan |
| Otorisasi | Tidak ada akun/server authorization | Bisa memakai role dan access control |

Untuk produk belajar personal tanpa akun, local-first memberi kompleksitas operasional dan risiko privasi yang lebih rendah. Jika kebutuhan berubah menjadi sinkronisasi antar perangkat, leaderboard, admin content, atau laporan terpusat, adapter ini menjadi seam untuk menambahkan backend tanpa mengubah komponen UI secara menyeluruh.

## Verifikasi

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Test mencakup scoring parity, reducer progress, export/import, snapshot browser, migration registry, filesystem persistence, atomic file write, dan attempt immutability.
