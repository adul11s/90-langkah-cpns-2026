# Hari 17 — Deret aritmetika dan pola

**Durasi:** 120 menit · **Kompetensi:** TIU — deret numerik · **Prasyarat:** Hari 2, operasi hitung dasar.

## Tujuan belajar

Tentukan aturan paling sederhana yang konsisten. Setelah sesi ini, kamu bisa menyebutkan aturan sebuah barisan dengan kalimat yang jelas, memeriksa apakah aturan itu cocok dengan data, lalu menggunakannya untuk memprediksi suku berikutnya dan suku yang lebih jauh. Target evaluasi adalah **8 dari 10 pola tepat** pada latihan deret baru.

## 1. Bedakan suku, nilai suku, dan indeks

Dalam soal TIU, istilah *deret angka* sering dipakai untuk menyebut daftar yang harus dilanjutkan. Secara matematika, daftar berurutan disebut **barisan**, sedangkan **deret** adalah penjumlahan suku-sukunya. Paket ini melatih pencarian nilai pada barisan. Jika pertanyaannya meminta suku ke-8, carilah satu nilai pada posisi itu.

Bayangkan setiap angka berada di kotak bernomor. Nomor kotak adalah **indeks**, dimulai dari 1. Angka di dalam kotak adalah **nilai suku**. Pada daftar berikut, nilai 19 muncul pada indeks 3. Penulisan `U₃ = 19` berarti “suku ke-3 bernilai 19”.

| Indeks | 1 | 2 | 3 | 4 |
| --- | ---: | ---: | ---: | ---: |
| Nilai suku | 7 | 13 | 19 | 25 |

Dari kotak 1 ke kotak 4 ada tiga perpindahan: 1 ke 2, 2 ke 3, lalu 3 ke 4. Prinsip yang sama berlaku untuk posisi jauh. Dari indeks 1 ke indeks 20 ada 19 perpindahan. Dari indeks 4 ke indeks 20 ada 16 perpindahan. Hitung selisih kedua indeks sebelum menerapkan aturan.

Untuk mencari selisih, kurangkan nilai sebelumnya dari nilai sesudahnya. Dari 13 ke 19, hitung `19 − 13 = 6`. Dari 19 ke 13, hitung `13 − 19 = −6`. Tanda minus menyatakan barisan turun. Jika semua sukunya sama, selisihnya nol.

## 2. Selisih tetap

Tulis selisih pertama di antara setiap dua suku. Jika semuanya sama, pola paling langsung adalah menambah bilangan yang sama setiap kali maju satu indeks. Bilangan tersebut biasa disebut **beda**, ditulis `d`. Beda positif membuat nilai naik, beda negatif membuat nilai turun, dan beda nol membuat nilai tetap.

Untuk mencari suku berikutnya, tambahkan satu beda ke suku terakhir. Kalau yang diminta jauh, gunakan salah satu suku yang sudah diketahui sebagai titik awal. Dari suku pertama, rumusnya `Uₙ = U₁ + (n − 1) × d`. Dari suku yang sudah dikenal pada posisi `k`, rumusnya `Uₙ = Uₖ + (n − k) × d`. Rumus ini berlaku jika beda tetap. Bila posisi yang dicari lebih awal, selisih indeks menjadi negatif. Kamu juga bisa mundur satu posisi dengan mengurangkan beda dari nilai yang sekarang.

### Contoh 1 — Maju jauh dengan beda negatif

Diketahui `54, 47, 40, 33, …`. Cari suku ke-5 dan ke-12.

1. Hitung selisih berurutan: `47 − 54 = −7`, `40 − 47 = −7`, dan `33 − 40 = −7`.
2. Suku ke-5 berjarak satu langkah dari suku ke-4. Hitung `33 − 7 = 26`.
3. Suku ke-12 berjarak delapan langkah dari suku ke-4. Hitung `33 + 8 × (−7) = −23`.
4. Cek dari titik lain: dari suku ke-5 ke suku ke-12 ada tujuh langkah. `26 + 7 × (−7) = −23`, sama dengan hasil sebelumnya.

Jika sebuah pilihan jawaban menghitung 12 langkah dari suku pertama, balik ke gambar kotak bernomor. Kotak pertama sudah ditempati, sehingga hanya perlu 11 langkah untuk mencapai kotak ke-12 dari sana.

## 3. Selisih bertingkat

Jika selisih pertama berubah, cek apakah perubahannya teratur. Buat baris kedua dengan mengurangkan setiap selisih pertama dari selisih pertama berikutnya. Hasilnya disebut **selisih kedua**. Perhatikan bahwa selisih pertama digunakan pada perpindahan antar-suku, sedangkan selisih kedua digunakan pada perpindahan antar-selisih.

Contohnya, selisih pertama `3, 7, 11` memiliki selisih kedua `4, 4`. Untuk maju, lanjutkan selisih pertamanya menjadi `15, 19, 23`, lalu tambahkan setiap selisih baru pada suku yang mendahuluinya. Perubahan juga bisa negatif. Jika selisih pertamanya `8, 5, 2` dan perubahannya selalu `−3`, selisih berikutnya `−1`. Nilai suku bisa beralih dari naik menjadi turun.

Untuk posisi jauh, tulis semua selisih yang dilewati. Jika selisih kedua tetap, daftar selisih itu sendiri memiliki beda tetap. Kamu dapat menjumlahkannya satu per satu, atau memakai pasangan awalan-akhiran. Rumus jumlahnya adalah **banyak langkah × (selisih pertama yang dipakai + selisih terakhir yang dipakai) ÷ 2**. Kedua selisih di dalam kurung berasal dari rentang yang sedang kamu tempuh.

### Contoh 2 — Dua tingkat dan lompatan lima posisi

Diketahui `2, 5, 12, 23, …`. Cari suku ke-5 dan ke-9.

1. Catat selisih pertama: `+3, +7, +11`. Selisih keduanya `+4, +4`.
2. Perpindahan dari indeks 4 ke 5 memakai selisih baru `11 + 4 = 15`, sehingga `U₅ = 23 + 15 = 38`.
3. Dari indeks 4 ke 9 ada lima perpindahan dengan selisih `15, 19, 23, 27, 31`. Jumlahnya `5 × (15 + 31) ÷ 2 = 115`. Maka `U₉ = 23 + 115 = 138`.
4. Cek dengan mulai dari 38. Tambahkan 19, 23, 27, dan 31 secara berurutan. Kamu memperoleh 57, 80, 107, dan akhirnya 138.

Kesalahan yang sering muncul di sini adalah langsung menambah 4 ke 23. Angka 4 memperbarui selisih antar-suku. Angka yang ditambahkan ke 23 adalah 15, yaitu selisih yang sudah diperbarui.

## 4. Uji lebih dari satu aturan

Tiga suku awal bisa cocok dengan beberapa aturan. Di soal pilihan ganda, gunakan petunjuk atau keluarga aturan yang disebut di soal. Jika pilihan aturan diberikan, uji semuanya pada data yang ada. Satu ketidakcocokan cukup untuk menggugurkan sebuah kandidat. Bila beberapa kandidat masih cocok, periksa posisi tambahan yang diketahui. Untuk data terbatas, “paling sederhana” berarti aturan yang konsisten, mudah dinyatakan, dan memakai sesedikit mungkin pengecualian di antara kandidat yang masuk akal. Barisan berhingga saja tidak menentukan satu-satunya kelanjutan matematis.

Cara kerja yang bisa dipakai:

1. Nomori posisi dan tandai angka yang sudah diketahui. Bedakan posisi yang dipakai untuk menguji aturan dari posisi yang akan diprediksi.
2. Tuliskan semua selisih berurutan. Uji selisih tetap terlebih dahulu, lalu selisih kedua tetap jika beda pertama berubah.
3. Jika dua kandidat masih masuk akal, cari posisi tempat prediksinya berbeda. Gunakan angka yang sudah diketahui pada posisi itu untuk membandingkan keduanya.
4. Setelah memilih kandidat, uji lagi pada posisi lain yang tersedia. Jika posisi lain masih kosong, tulis hasilnya sebagai **prediksi** dan hitung ulang dari titik awal berbeda atau dengan penjumlahan bertahap.

### Contoh 3 — Dua aturan sepakat di awal, lalu berpisah

Tiga suku pertama adalah `3, 6, 11`. Kandidat A memakai selisih `+3, +5, +7, +9, …`. Kandidat B mengulang selisih `+3, +5`. Nilai suku ke-4 tercatat 18 dan suku ke-6 tercatat 38.

1. Kedua kandidat menghasilkan 6 dan 11 dari nilai awal 3. Tiga suku awal belum bisa membedakannya.
2. Pada posisi 4, A menghasilkan `11 + 7 = 18`, sementara B menghasilkan `11 + 3 = 14`. Data posisi 4 mendukung A.
3. Uji posisi 6. Dengan A, posisi 5 bernilai `18 + 9 = 27` dan posisi 6 bernilai `27 + 11 = 38`. B menghasilkan 19 di posisi 5 dan 22 di posisi 6.
4. Jika diminta posisi berikutnya setelah posisi 6, A memakai selisih `+13`. Prediksi posisi 7 adalah 51.

## Jebakan pola semu

- **Terpaku pada pasangan awal.** Pada `8, 12, 16, 21, 26`, dua selisih pertama sama, yaitu 4. Posisi berikutnya memberi 5. Tulis semua selisih sebelum menyimpulkan.
- **Mengabaikan tanda.** Pada barisan menurun, selisih negatif. Gunakan urutan “nilai sesudah dikurangi nilai sebelum” secara konsisten.
- **Menggeser indeks saat ada titik-titik.** Jika soal melompat dari suku ke-4 ke suku ke-8, terdapat empat perpindahan. Jangan memperlakukan kedua indeks itu sebagai tetangga.
- **Mengandalkan angka yang kebetulan ada di pilihan.** Sebutkan dulu aturan yang kamu pakai dan uji pada sedikitnya dua posisi. Angka yang cocok di satu posisi masih bisa berasal dari aturan keliru.

## Jadwal belajar 120 menit

| Menit | Kegiatan |
| --- | --- |
| 0–5 | Pemanasan Hari 2. Hitung `16 − 21`, `−3 + 7`, dan `6 × (−2)`. |
| 5–30 | Pelajari indeks dan dua tingkat selisih. Tulis tabel posisi dan nilai di kertas. |
| 30–55 | Kerjakan tiga contoh di materi dan pilih dua contoh tambahan di tab Contoh Soal. |
| 55–75 | Kerjakan enam soal terbimbing. Uji prediksi satu aturan pada dua posisi berbeda dan tulis alasannya. |
| 75–105 | Jawab 10 soal diagnostik tanpa petunjuk. Catat aturan dan prediksi sebelum membuka pembahasan. |
| 105–120 | Cocokkan hasil, kelompokkan kesalahan, dan pilih latihan pengganti sesuai rubrik. |

Soal terbimbing yang belum sempat dikerjakan dan 10 soal mandiri bisa dipakai untuk pengulangan. Mulai dengan soal sesuai jenis kesalahanmu. Jika kamu sering tertukar antara indeks dan nilai, mulai dengan memberi nomor semua posisi sebelum menghitung.

## Rubrik evaluasi — latihan deret baru

Beri **1 poin** per soal diagnostik bila pilihan aturan dan kedua nilai yang diminta tepat. Beri **0 poin** jika salah satu bagian keliru atau soal kosong. Setelah selesai, catat penyebab kesalahan dengan kategori indeks, tanda, tingkat selisih, atau verifikasi.

- **8–10 poin:** target harian tercapai. Ulangi soal yang keliru dan jelaskan bagaimana kamu menguji dua posisi.
- **6–7 poin:** kerjakan tiga soal mandiri dengan jenis kesalahan terbanyak, lalu hitung ulang semua jawaban yang keliru.
- **0–5 poin:** ulangi tabel indeks dan selisih, lalu kerjakan ulang Contoh 1 atau 2 sebelum beralih ke soal mandiri.

Untuk review, gunakan flashcard pada H+1 dan H+3. Pada H+7, H+14, dan H+30, ambil satu barisan, catat satu prediksi dekat dan satu prediksi jauh, lalu cocokkan melalui dua cara hitung. Materi dan soal merupakan latihan asli paket lokal `local-day-017` dengan status sumber `UNVERIFIED`.
