# Rancangan Migrasi CPNS Learning Center

## Tujuan

Memigrasikan aplikasi CPNS Learning Center dari server Python dan Vanilla JavaScript menjadi aplikasi Next.js + React + TypeScript yang dapat dideploy ke Vercel.

Pada deployment Vercel, data profil, progres belajar, attempt latihan, dan pengaturan disimpan hanya di browser pengguna melalui `localStorage`. Saat repo dijalankan sendiri di laptop, aplikasi memakai adapter filesystem dan menulis ke `data/local/` seperti aplikasi sekarang. Tidak ada database atau akun pada kedua mode tersebut.

Dokumen ini adalah rancangan migrasi dan urutan implementasi. Kode Python lama tidak dihapus sampai jalur Next.js lulus verifikasi paritas dan deployment preview.

## Keputusan arsitektur

- Framework: Next.js App Router.
- UI: React + TypeScript.
- Deployment: Vercel.
- Sumber konten: folder `curriculum/`, terutama `roadmap.json`, `manifest.json`, dan paket `day-001` sampai `day-090`.
- Mode persistence web/Vercel: `localStorage` dengan key berversi.
- Mode persistence lokal: filesystem repo melalui route internal Next.js yang hanya aktif saat mode lokal dipilih.
- Cookie: hanya opsional untuk flag ringan seperti versi onboarding; bukan sumber penyimpanan progres.
- State aplikasi: React Context + `useReducer` atau hook lokal yang terpisah berdasarkan domain. Tidak menambah state library sebelum kebutuhan nyata muncul.
- Konten statis: digenerasi saat build ke `public/content/`, bukan dibaca dari filesystem pada runtime browser.
- Scoring: dipindahkan ke fungsi TypeScript murni yang tidak bergantung pada browser atau server.
- API route write: tidak aktif pada mode web/Vercel; hanya route internal lokal yang meneruskan state ke filesystem saat aplikasi dijalankan di laptop.
- Server database: tidak digunakan.
- Data lokal lama: dipertahankan melalui fitur export/import JSON; tidak dibaca langsung dari filesystem deployment.

### Alasan keputusan

Next.js memberi routing, build statis, metadata, dan deployment Vercel dalam satu aplikasi. `localStorage` sesuai kebutuhan progres per pengunjung, tetapi harus dipakai di client-only boundary karena tidak tersedia saat SSR. Untuk penggunaan lokal, adapter filesystem mempertahankan perilaku aplikasi saat ini. Cookie tidak cocok untuk seluruh progress karena batas ukuran kecil dan dikirim pada setiap request.

## Mode persistence

Satu UI memakai interface yang sama, tetapi implementasinya dipilih dari mode runtime.

```text
PersistenceAdapter
  ├─ BrowserStorageAdapter   -> localStorage, mode web/Vercel
  └─ FileStorageAdapter      -> data/local/, mode laptop
```

### Mode web/Vercel

- `NEXT_PUBLIC_CPNS_PERSISTENCE_MODE=browser`.
- Semua operasi baca/tulis dilakukan client-side ke `localStorage`.
- Route `/api/local/*` menolak operasi atau tidak diekspos pada deployment web.
- Setiap browser/perangkat memiliki profil dan progres sendiri.
- Tidak ada sinkronisasi antar perangkat.

### Mode lokal/laptop

- `NEXT_PUBLIC_CPNS_PERSISTENCE_MODE=filesystem`.
- Jalankan Next.js dengan Node runtime, bukan static export murni.
- Komponen React memanggil route internal `/api/local/state` untuk baca/tulis state lokal.
- Route hanya boleh aktif ketika mode filesystem dipilih dan proses berjalan di laptop pengguna.
- Adapter server menulis secara atomic ke `data/local/` dan mempertahankan struktur yang sudah dipakai aplikasi Python.
- Jika route dipanggil saat mode browser, kembalikan `404` atau `405`; jangan pernah fallback diam-diam ke filesystem.

Perintah yang disarankan:

```bash
npm run dev:web    # localStorage, simulasi deployment Vercel
npm run dev:local  # data/local/, penggunaan lokal seperti aplikasi sekarang
```

Vercel wajib memakai `browser`, meskipun repository menyediakan script lokal. Nilai mode tidak boleh ditentukan hanya dari hostname karena developer dapat menjalankan hostname lokal dengan konfigurasi berbeda.

## Audit halaman sumber

File sumber: `90_langkah_lolos_cpns_2026.html`.

### Bagian yang dapat dipertahankan

- Hero dan CTA utama “Mulai Langkah Pertama”.
- Tiga fase belajar: hari 1–30, 31–60, dan 61–90.
- Pengenalan kategori TWK, TIU, dan TKP.
- Mini kuis sebagai contoh interaksi di landing page.
- Arah visual, warna, dan struktur informasi sebagai baseline desain.

### Bagian yang harus diubah

- Kartu fase harus membaca judul, objective, topic, dan status dari `curriculum/roadmap.json`, bukan data hard-coded.
- Mini kuis harus mengambil soal dari konten kurikulum atau ditandai jelas sebagai demo. Soal tidak boleh dianggap sebagai bank soal utama hanya karena tampil di landing page.
- Hero stats seperti `90`, `3`, dan `1500+` harus berasal dari manifest atau diberi label sebagai copy marketing. Nilai yang tidak dapat dibuktikan tidak boleh tampil sebagai fakta kurikulum.
- Welcome modal diganti menjadi route onboarding dengan form username, target nilai, dan target kementerian.
- Tombol mulai harus membuat profil lokal sebelum mengarahkan pengguna ke dashboard.
- Tailwind CDN dan inline state JavaScript diganti dengan komponen React dan stylesheet yang dibundel.
- Jadwal, bobot, dan ambang ujian dari `config/exam-config.json` tetap diberi label `UNVERIFIED` sampai sumbernya diverifikasi; jangan menyajikannya sebagai aturan resmi.

### Hasil pemeriksaan kesesuaian kurikulum

Secara struktur, pembagian tiga fase dan kategori SKD pada halaman HTML sesuai dengan roadmap 90 hari. Kesesuaian ini masih bersifat tingkat tinggi. Halaman HTML belum menampilkan seluruh judul harian dan belum terhubung dengan `manifest.json`, sehingga implementasi baru wajib menjadikan data kurikulum repo sebagai sumber kebenaran.

Konfigurasi repo menyatakan 110 soal dalam 100 menit. Angka ini konsisten dengan copy simulasi pada halaman HTML, tetapi status konfigurasi masih `UNVERIFIED`.

## Alur produk baru

```text
/                         Landing page
  -> /mulai                Onboarding profil
       -> simpan lokal
            -> /dashboard  Ringkasan progres
                 -> /hari/[day]       Materi hari tertentu
                 -> /latihan/[day]    Latihan dan scoring
                 -> /review            Review jawaban dan kelemahan
                 -> /pengaturan        Edit profil, export, import, reset
```

### 1. Landing page `/`

Menampilkan pesan utama, manfaat program, peta tiga fase, kategori SKD, dan CTA mulai. Jika profil lokal sudah ada, CTA utama berubah menjadi “Lanjutkan belajar” dan mengarah ke `/dashboard`.

Landing page tidak melakukan write ke server dan tidak menganggap data lokal tersedia sebelum client hydration selesai.

### 2. Onboarding `/mulai`

Field wajib:

- `username`: 2–40 karakter setelah trim.
- `targetScore`: bilangan 0–550.
- `targetMinistry`: 2–120 karakter setelah trim.

Field opsional:

- `targetPosition`: posisi yang dituju. Jika tidak diisi, tampilkan pilihan “Belum ditentukan”; jangan menyalin data personal dari `config/profile.json` ke semua pengguna.

Validasi dilakukan di client sebelum penyimpanan. Setelah berhasil, aplikasi membuat `profileId` acak lokal, menyimpan profil, membuat progres kosong hari 1–90, lalu mengarahkan ke `/dashboard`.

### 3. Dashboard `/dashboard`

Menampilkan:

- nama pengguna dan target kementerian;
- target nilai;
- persentase hari selesai dari 90;
- fase aktif dan hari berikutnya;
- kartu TWK, TIU, dan TKP berdasarkan attempt lokal;
- skor attempt terakhir dan skor terbaik;
- CTA “Lanjutkan hari X”;
- peringatan jika storage browser tidak tersedia atau data rusak.

Dashboard tidak menghitung status dari data hard-coded. Semua ringkasan diturunkan dari `progress`, `attempts`, dan konten manifest.

### 4. Materi `/hari/[day]`

Menampilkan `lesson.md`, metadata, contoh, dan latihan terarah dari paket hari yang dipilih. Hari hanya valid pada rentang 1–90 dan harus ada di manifest.

Menekan “tandai materi selesai” memperbarui progres secara idempotent. Membuka halaman tidak otomatis menandai selesai.

### 5. Latihan `/latihan/[day]`

Menampilkan mode `guided`, `independent`, atau `diagnostic` sesuai paket hari. Jawaban aktif disimpan sebagai draft lokal agar refresh tidak menghapus pekerjaan yang sedang berjalan.

Saat submit:

1. snapshot soal, versi soal, opsi, dan jawaban dibuat;
2. fungsi scoring TypeScript menghitung hasil berdasarkan snapshot konfigurasi;
3. attempt final disimpan ke `attempts`;
4. draft dihapus hanya setelah attempt berhasil tersimpan;
5. pengguna diarahkan ke halaman hasil/review.

### 6. Review `/review`

Menampilkan soal yang salah/kosong, kategori lemah, rekomendasi hari terkait, dan catatan lokal. Review tidak memanggil AI atau API eksternal.

### 7. Pengaturan `/pengaturan`

Menyediakan edit profil, export backup JSON, import backup JSON, dan reset data lokal. Reset harus meminta konfirmasi eksplisit dan menjelaskan bahwa data yang terhapus tidak dapat dipulihkan tanpa backup.

## Target struktur Next.js

Struktur berikut adalah target; nama dapat disesuaikan saat scaffold selama kontrak publiknya tetap sama.

```text
src/
  app/
    layout.tsx
    page.tsx
    mulai/page.tsx
    dashboard/page.tsx
    hari/[day]/page.tsx
    latihan/[day]/page.tsx
    review/page.tsx
    pengaturan/page.tsx
    api/local/state/route.ts
    not-found.tsx
    globals.css
  components/
    landing/
    onboarding/
    dashboard/
    lessons/
    practice/
    review/
    settings/
    ui/
  content/
    types.ts
    loader.ts
    generated/
  domain/
    scoring.ts
    progress.ts
    analytics.ts
    review.ts
    randomization.ts
    deadline.ts
  state/
    AppProvider.tsx
    storage.ts
    browser-adapter.ts
    file-adapter-client.ts
    reducer.ts
    selectors.ts
  server/
    file-storage.ts
  lib/
    validation.ts
    ids.ts
    dates.ts
    export-import.ts
  types/
    profile.ts
    progress.ts
    attempt.ts
    exam.ts
scripts/
  generate-content.mjs
  validate-content.mjs
public/
  content/
```

Tanggung jawab utama:

- `content/`: adapter dari file kurikulum menjadi payload yang aman untuk browser.
- `domain/`: aturan bisnis murni dan mudah diuji tanpa React.
- `state/`: lifecycle state lokal, hydration, migrasi schema, dan autosave.
- `state/browser-adapter.ts`: implementasi `PersistenceAdapter` berbasis `localStorage`.
- `state/file-adapter-client.ts`: client adapter yang memanggil route lokal tanpa mengetahui detail filesystem.
- `server/file-storage.ts`: Node-only adapter yang membaca/menulis `data/local/` secara atomic.
- `src/app/api/local/state/route.ts`: jembatan lokal yang ditolak pada mode web/Vercel.
- `components/`: tampilan dan interaksi; tidak boleh membaca `localStorage` langsung.
- `lib/`: utilitas validasi, ID, tanggal, dan export/import.
- `scripts/`: generator/validator build. Selama transisi, validator Python lama tetap menjadi oracle pembanding.

## Pemetaan Python ke TypeScript

| Sumber lama | Target baru | Catatan |
|---|---|---|
| `server.py` static serving | Next.js App Router + Vercel static assets | Tidak ada server write |
| `server.py /api/status` | selector dashboard + build health check | Status dibaca dari manifest lokal |
| `server.py /api/profile` | loader konten publik | Profil pengguna tidak lagi berasal dari server |
| `server.py /api/lesson/:day` | `content/loader.ts` + route `/hari/[day]` | Payload digenerasi saat build |
| `core/scoring.py` | `domain/scoring.ts` | Pertahankan aturan snapshot dan status threshold |
| `core/exam.py` | `domain/exam.ts` + state latihan | Draft dan attempt disimpan lokal |
| `core/exam_pools.py` | `content/loader.ts` + `domain/randomization.ts` | Jangan kirim kunci jawaban ke UI latihan sebelum submit |
| `core/analytics.py` | `domain/analytics.ts` | Input berasal dari attempt lokal |
| `core/review.py` | `domain/review.ts` | Review offline |
| `core/attendance.py` | `domain/progress.ts` | Event hadir menjadi state progres lokal |
| `core/adaptive.py` | `domain/adaptive.ts` | Port setelah kontrak dashboard stabil |
| `core/deadline.py` | `domain/deadline.ts` | Gunakan timestamp attempt, bukan jam server |
| `core/randomization.py` | `domain/randomization.ts` | Seed harus tersimpan pada draft/attempt |
| `core/exporter.py` | `lib/export-import.ts` | Download JSON/CSV/Markdown dari browser |
| `core/backup.py` | `lib/export-import.ts` | Import harus divalidasi dan idempotent |
| `core/storage.py` | `state/storage.ts` + `server/file-storage.ts` | Pertahankan filesystem pada mode laptop; gunakan adapter browser pada mode web |
| `server.py` write endpoints | `src/app/api/local/state/route.ts` | Hanya aktif pada mode filesystem lokal |
| `app/*.js` | `src/app/*` + `src/components/*` | Pemetaan ulang per route, bukan translasi satu file |
| `scripts/validate_content.py` | `scripts/validate-content.mjs` | Port setelah hasil validator dibandingkan |

## Kontrak penyimpanan browser

### Key

```text
cpns.profile.v1
cpns.progress.v1
cpns.attempts.v1
cpns.drafts.v1
cpns.settings.v1
```

### Profile

```ts
type ProfileV1 = {
  schemaVersion: 1;
  profileId: string;
  username: string;
  targetScore: number;
  targetMinistry: string;
  targetPosition?: string;
  createdAt: string;
  updatedAt: string;
};
```

### Progress

```ts
type ProgressV1 = {
  schemaVersion: 1;
  currentDay: number;
  completedDays: number[];
  lessonStates: Record<string, {
    status: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
    startedAt?: string;
    completedAt?: string;
  }>;
  updatedAt: string;
};
```

### Attempts dan draft

Attempt mempertahankan kontrak data lama yang relevan: `attemptId`, `examId`, `examVersion`, `day`, `examType`, timestamp, snapshot jawaban, `scoringConfigSnapshot`, `categoryScores`, `summary`, dan `reviewStatus`.

Draft memiliki `draftId`, `day`, `mode`, `questionIds`, `selectedOptionIds`, `startedAt`, `updatedAt`, dan `expiresAt` opsional. Draft tidak boleh berisi hasil final yang dapat membuat dashboard menghitung skor ganda.

Semua parser storage harus:

- memeriksa `schemaVersion`;
- memvalidasi tipe dan rentang angka;
- mengabaikan record rusak dengan peringatan yang dapat dibaca pengguna;
- tidak melempar error hydration ke seluruh aplikasi;
- menulis hasil reducer hanya setelah validasi state selesai;
- pada browser, memakai satu operasi `setItem` per key;
- pada filesystem, memakai temporary file + atomic rename dan tidak menimpa record immutable dengan ID sama.

### Interface adapter

UI dan domain hanya bergantung pada interface berikut:

```ts
interface PersistenceAdapter {
  load(): Promise<AppState>;
  save(state: AppState): Promise<void>;
  export(): Promise<BackupV1>;
  import(backup: BackupV1, strategy: "merge" | "replace"): Promise<ImportReport>;
}
```

`BrowserStorageAdapter` mengimplementasikan method tersebut dengan `localStorage`. `FileStorageAdapter` mengimplementasikannya di Node dan dipanggil melalui route lokal. `AppProvider` memilih adapter dari `NEXT_PUBLIC_CPNS_PERSISTENCE_MODE`; komponen halaman tidak boleh melakukan pengecekan `window.localStorage`, `process.env`, atau filesystem sendiri.

### Layout filesystem mode lokal

Adapter lokal mempertahankan lokasi data repo berikut:

```text
data/local/
  profile.json
  progress.json
  reader.json
  attempts/<attemptId>.json
  exam-drafts/<examId>.json
  reviews/<reviewId>.json
```

`exports/` tetap menjadi output laporan yang dapat dibuat dari attempt. Folder tersebut bukan sumber state utama. Penulisan file harus atomic, menolak symlink/path traversal, memeriksa ukuran payload, dan memakai aturan validasi setara dengan `core/storage.py` sebelum modul Python dipensiunkan.

## Migrasi data lama

### Data pengguna lokal

Filesystem lama berisi data di `data/local/` dan laporan di `exports/`. Data tersebut tidak boleh otomatis ikut ke bundle Vercel dan tidak boleh menjadi data bersama semua pengunjung.

Jalur migrasi yang aman:

1. Tambahkan export JSON pada aplikasi Python lama.
2. Tambahkan import JSON pada aplikasi Next.js.
3. Validasi file import terhadap schema versi yang diterima.
4. Tampilkan preview jumlah profile, progress, draft, dan attempt yang akan digabung.
5. Gabungkan secara idempotent berdasarkan `profileId`, `draftId`, dan `attemptId`.
6. Simpan backup sebelum replace/merge.
7. Laporkan record yang ditolak tanpa membatalkan record valid.

Jika pengguna tidak memiliki backup, onboarding baru dimulai dari hari 1. Tidak ada upaya membaca filesystem server dari browser.

### Migrasi schema lokal masa depan

Gunakan fungsi berantai:

```text
read raw -> detect version -> migrate vN to vN+1 -> validate -> expose current state
```

Migrasi harus idempotent. Jangan menghapus key versi lama sampai state versi baru berhasil ditulis dan dibaca kembali.

## Tahapan implementasi

### Tahap 0 — baseline dan batas publik

- Catat hasil validator Python saat ini sebagai baseline.
- Pisahkan data pribadi `data/local/` dan `exports/` dari artefak deploy.
- Pastikan `90_langkah_lolos_cpns_2026.html` tetap dapat dibuka sebagai fallback selama migrasi.
- Tambahkan keputusan arsitektur ini ke dokumentasi proyek.

Exit criteria: baseline tercatat, tidak ada data pengguna lokal yang masuk ke bundle preview, dan fallback masih dapat digunakan.

### Tahap 1 — scaffold Next.js

- Buat `package.json`, konfigurasi TypeScript, Next.js, lint, test, dan build.
- Buat `src/app/layout.tsx`, `src/app/page.tsx`, dan `globals.css`.
- Buat dua script runtime: `dev:web` dengan browser adapter dan `dev:local` dengan filesystem adapter.
- Tambahkan guard route lokal agar mode browser/Vercel tidak pernah menulis ke repo.
- Buat pipeline `generate-content.mjs` yang membaca kurikulum dan menghasilkan `public/content/`.
- Buat smoke test route root dan build preview.

Exit criteria: `npm run build` menghasilkan aplikasi Vercel tanpa membaca Python atau filesystem progress saat runtime; `npm run dev:local` dapat membaca/menulis `data/local/`.

### Tahap 2 — adapter konten dan parity validator

- Port tipe lesson, metadata, practice, examples, manifest, dan roadmap.
- Bandingkan jumlah hari, status, kategori, dan question IDs antara Python validator dan adapter TypeScript.
- Tambahkan fail-fast jika satu hari hilang atau status konten tidak valid.

Exit criteria: 90 paket hari tersedia di build dan hasil validasi sama dengan baseline Python untuk field yang dipetakan.

### Tahap 3 — onboarding dan storage

- Implementasikan interface adapter, browser adapter, file adapter, parser storage, schema version, reducer, dan `AppProvider`.
- Implementasikan form `/mulai` dengan validasi field.
- Implementasikan redirect ke `/dashboard` setelah profile valid.
- Uji refresh, tab baru, storage kosong, storage rusak, storage tidak tersedia, filesystem lokal tidak tersedia, serta mode yang salah.

Exit criteria: mode web menyimpan progress tanpa write request ke server; mode lokal menyimpan progress ke `data/local/` dan dapat dibaca ulang setelah restart.

### Tahap 4 — landing dan dashboard

- Port visual penting dari HTML sumber.
- Ganti data fase hard-coded dengan roadmap.
- Implementasikan selector progress, target, attempt terakhir, dan fase aktif.
- Tambahkan empty state dan recovery state.

Exit criteria: dashboard baru setelah onboarding menampilkan data pengguna yang benar dan tidak menampilkan progress pengguna lain.

### Tahap 5 — materi, latihan, dan scoring

- Implementasikan `/hari/[day]`.
- Port scoring objektif dan TKP sebagai fungsi murni.
- Implementasikan draft autosave dan attempt final.
- Implementasikan hasil, review, dan rekomendasi offline.

Exit criteria: fixture attempt yang sama menghasilkan skor yang sama antara Python dan TypeScript; submit dua kali tidak menggandakan attempt secara tidak sengaja.

### Tahap 6 — export/import dan pengaturan

- Port backup dan exporter ke browser download.
- Implementasikan import preview, merge idempotent, invalid record report, dan reset dengan konfirmasi.

Exit criteria: round-trip export -> import mempertahankan profile, progress, draft, dan attempt.

### Tahap 7 — deployment preview dan cutover

- Deploy preview Vercel.
- Jalankan typecheck, lint, unit test, content validation, build, dan browser smoke test.
- Bandingkan landing, onboarding, dashboard, materi, latihan, dan export/import di browser nyata.
- Publikasikan Next.js sebagai entry point utama.
- Pertahankan HTML lama dan server Python untuk rollback sementara.

Exit criteria: preview lulus seluruh gate dan rollback ke entry point lama masih dapat dilakukan tanpa kehilangan data export.

### Tahap 8 — contract Python

Dilakukan hanya setelah periode verifikasi dan parity terpenuhi:

- port validator/script konten yang masih diperlukan ke Node.js;
- tandai `server.py`, `core/`, dan `app/*.js` sebagai legacy;
- hapus runtime Python hanya dengan persetujuan terpisah setelah pengecekan referensi selesai;
- jangan menghapus `curriculum/`, schema, source index, atau fixture yang masih menjadi source of truth.

Tahap ini adalah perubahan destruktif terhadap jalur rollback, sehingga tidak boleh digabung otomatis dengan tahap cutover.

## Strategi rollback

### Sebelum cutover

- Batalkan deployment preview atau kembali ke branch/commit sebelum migrasi.
- Python server tetap menjadi jalur baca lama.
- Data pengguna browser baru tidak memengaruhi data Python karena keduanya terpisah.

### Setelah cutover

- Kembalikan entry point ke deployment Python/static lama.
- Pengguna Next.js mengekspor backup JSON sebelum rollback jika ada attempt/progress baru.
- Import backup dilakukan saat Next.js aktif kembali.

### Batas rollback

Setelah `server.py`, `core/`, atau format lama dihapus, rollback otomatis tidak lagi tersedia. Karena itu penghapusan tersebut hanya boleh dilakukan setelah semua test parity dan backup/import lulus.

## Keamanan dan privasi

- Jangan deploy `data/local/**`, `exports/**`, token, `.env`, atau profil personal ke Vercel. Mode web harus selalu berjalan tanpa filesystem persistence.
- Jangan menaruh kunci jawaban pada payload client sebelum latihan selesai jika mode latihan memerlukan kerahasiaan jawaban.
- Anggap semua data `localStorage` dapat dibaca oleh JavaScript pada origin yang sama; jangan simpan password, token, atau data sensitif.
- Gunakan Content Security Policy dan hindari CDN script inline dari halaman lama pada aplikasi baru.
- Beri penjelasan bahwa menghapus storage browser menghapus progres jika pengguna belum export backup.
- Pada mode lokal, beri penjelasan bahwa `data/local/` berisi progres pribadi perangkat tersebut dan sebaiknya tidak di-commit atau dibagikan.

## Rencana pengujian

### Unit test domain

- scoring TWK/TIU benar, salah, kosong;
- scoring TKP dengan bobot minimum/maksimum;
- threshold `UNVERIFIED` tidak diklaim sebagai lulus;
- deadline dan waktu tersisa;
- randomization dengan seed yang sama;
- progres idempotent;
- analytics dari nol attempt dan banyak attempt;
- migrasi storage v1 dan record rusak;
- merge import tanpa duplikasi.

### Component/route test

- landing menampilkan tiga fase dari data roadmap;
- form menolak username/target nilai/kementerian invalid;
- onboarding membuat state baru dan mengarahkan ke dashboard;
- dashboard empty state sebelum profile;
- dashboard tidak mencampur state antar profile browser;
- materi hari invalid menghasilkan not-found;
- draft tetap ada setelah refresh;
- submit membersihkan draft hanya setelah attempt tersimpan.
- mode browser tidak memanggil route filesystem;
- mode lokal membaca state dari `data/local/` setelah proses dimulai ulang;
- mode lokal menolak path traversal, symlink target, payload terlalu besar, dan duplicate attempt ID.

### Verification commands

Selama masa transisi:

```bash
python3 scripts/validate_content.py
python3 -m unittest discover -s tests -q
npm run typecheck
npm run lint
npm test
npm run build
```

Setelah Python selesai dipensiunkan, validator pertama dan suite Python diganti dengan padanan Node.js yang sudah dibandingkan hasilnya terhadap baseline.

## Definition of Done

Migrasi dianggap selesai hanya jika semua kondisi berikut terpenuhi:

- landing page Next.js menggantikan HTML lama dan membaca roadmap repo;
- onboarding menyimpan username, target nilai, dan target kementerian secara lokal;
- dashboard dan halaman materi berjalan untuk hari 1–90;
- latihan, scoring, draft, attempt, review, dan export/import berjalan offline;
- tidak ada database untuk progress pengguna;
- mode web tidak memiliki API write untuk progress, sedangkan mode lokal boleh memakai route internal khusus filesystem;
- `npm run dev:local` mempertahankan progress setelah restart dan `npm run dev:web` mengisolasi progress per browser;
- dua browser profile memiliki state yang terisolasi;
- data rusak tidak merusak hydration atau seluruh aplikasi;
- `npm run typecheck`, `npm run lint`, `npm test`, dan `npm run build` hijau;
- validator konten lulus;
- preview Vercel lulus browser smoke test;
- jalur rollback dan backup diuji;
- Python runtime baru dihapus setelah tahap contract terpisah disetujui.

## Urutan implementasi yang disarankan

1. Tahap 0: baseline dan proteksi data.
2. Tahap 1: scaffold Next.js.
3. Tahap 2: adapter konten.
4. Tahap 3: storage dan onboarding.
5. Tahap 4: landing dan dashboard.
6. Tahap 5: materi, latihan, dan scoring.
7. Tahap 6: export/import.
8. Tahap 7: preview dan cutover.
9. Tahap 8: penghapusan Python setelah persetujuan eksplisit.

