# Brief Styling UI — CPNS Learning Center

## Tujuan

Samakan seluruh halaman aplikasi dengan visual mock:

`/Users/chairunnisa/Downloads/90_langkah_lolos_cpns_2026.html`

Targetnya bukan hanya landing page, tetapi juga onboarding, dashboard, lesson, latihan, review, tryout, dan halaman hasil.

## Design system

- Font: Plus Jakarta Sans.
- Background utama: `#F8FAFC`.
- Navy: `#080E1E` dan `#0F172A`.
- Emerald/teal: `#10B981`, `#059669`, `#14B8A6`.
- Gold: `#FBBF24`, `#F59E0B`.
- Surface: white atau glass gelap dengan border putih transparan.
- Radius: 0.75–1.5rem.
- Shadow: lembut, cukup untuk memberi kedalaman; hindari shadow berat.
- Spacing: gunakan ritme konsisten 0.5rem, 1rem, 1.5rem, 2.5rem, 4rem.
- Konten utama: `width: min(100% - 2rem, 80rem)` dan terpusat.

## Shared shell

Semua halaman aplikasi perlu memiliki:

- header/navigation yang konsisten;
- brand mark dan CTA utama;
- wrapper halaman dengan lebar maksimal yang sama;
- state loading, empty, error, dan success yang memakai komponen visual yang sama;
- focus ring yang jelas untuk keyboard;
- tombol custom, bukan tampilan native browser.

## Styling lesson

Reader `/hari/[day]` menjadi prioritas setelah landing:

- header lesson berbentuk hero card dengan badge hari dan status konten;
- judul besar, tujuan belajar, dan progress indicator;
- sumber materi tampil sebagai source card dengan badge `VERIFIED` / `UNVERIFIED`;
- isi lesson berada dalam card putih dengan border, radius, dan shadow ringan;
- heading, paragraf, list, tabel, kode, dan callout Markdown memiliki style khusus;
- konsep penting memakai callout atau highlight emerald/gold;
- bagian rangkuman dan kartu ulang dibuat mudah dipindai;
- footer lesson memiliki CTA gradient `Kerjakan latihan hari ini`;
- tombol `Tandai materi selesai` memiliki state default, hover, focus, loading, dan completed;
- tambahkan navigasi hari sebelumnya/berikutnya bila tersedia.

## Styling halaman belajar lain

- Dashboard: stat card, progress bar, next action card, dan empty/error state mengikuti visual mock.
- Latihan: question card, option card, selected/correct/wrong state, navigation, dan result card harus memakai surface dan warna yang konsisten.
- Review: kelemahan per kategori memakai card, badge, dan progress indicator yang mudah dipindai.
- Tryout: CAT runner tetap fokus dan padat, tetapi memakai timer badge, status grid, question card, option card, confirmation dialog, dan result card bergaya mock.

## Animasi dan effect

Gunakan kembali pola dari mock secara hemat:

- `reveal` saat section masuk viewport;
- hover lift ringan pada card dan CTA;
- gradient CTA dengan glow halus;
- floating effect hanya untuk badge/ilustrasi, bukan teks panjang;
- ambient orb atau gradient background pada hero/section utama;
- transisi state pilihan jawaban dan progress bar;
- hormati `prefers-reduced-motion` dengan mematikan animasi non-esensial.

Jangan menambahkan particle/parallax ke setiap halaman. Effect berat cukup di landing dan hero utama agar lesson tetap nyaman dibaca.

## Responsive dan aksesibilitas

- Desktop: content card nyaman dibaca dengan kolom dan spacing luas.
- Tablet: grid turun menjadi dua kolom.
- Mobile: satu kolom, CTA full width, header menjadi mobile menu, tabel dapat discroll horizontal.
- Kontras teks dan status harus memenuhi WCAG AA.
- Semua button, link, input, dialog, dan option card dapat digunakan dengan keyboard.
- Status dinamis memakai `aria-live` seperlunya.
- Tidak boleh ada teks penting yang hanya disampaikan lewat warna atau animasi.

## Batasan implementasi

- Jangan menambah dependency production baru.
- Jangan mengubah scoring, persistence, kontrak attempt, atau isi materi dalam pekerjaan styling.
- Utamakan CSS global/token dan komponen shared; hindari style inline yang berulang.
- Pertahankan mode browser `localStorage` dan mode lokal `data/local/`.

## Urutan pengerjaan

1. Rapikan design token dan shared page shell.
2. Implementasikan lesson reader dan Markdown styles.
3. Samakan dashboard, latihan, review, dan pengaturan.
4. Samakan katalog, CAT runner, dan hasil tryout.
5. Uji desktop, tablet, mobile, keyboard, dan reduced motion.

## Acceptance criteria

- Tidak ada halaman utama yang kembali ke style browser default.
- Lesson terlihat satu keluarga visual dengan mock saat dibandingkan berdampingan.
- Hover, focus, selected, completed, error, dan loading memiliki state yang jelas.
- Animasi tersedia tetapi tidak mengganggu pembacaan dan berhenti pada reduced motion.
- Tidak ada overflow horizontal pada mobile kecuali tabel yang memang dapat discroll.
- Perubahan tidak memengaruhi data atau alur belajar.
- Verifikasi lulus:

```bash
npm run typecheck
npm run lint
npm test
npm run build
node scripts/browser_smoke_next.mjs
```
