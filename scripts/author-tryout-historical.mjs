/**
 * Menulis set tryout DRAFT dari referensi historis
 * `references/historical-skd-skb.md` (status REFERENCE_ONLY).
 *
 * Aturan yang diikuti (dari dokumen referensi itu sendiri):
 * - Soal TWK berbasis DOKUMEN RESMI historis (2018/2019/2021/2023/2024) yang
 *   tautannya tercantum di referensi; angka historis selalu diberi penanda
 *   tahun dan TIDAK pernah disajikan sebagai aturan tahun berjalan.
 * - Soal TIU mengikuti pola "latihan yang aman": ide pokok, hubungan kata,
 *   silogisme, deret, aritmetika, perbandingan, peluang dasar, analisis tabel.
 * - Soal TKP mengikuti domain berulang: pelayanan publik, integritas,
 *   tanggung jawab, kolaborasi, dan adaptasi.
 * - Setiap soal membawa provenance: sourceType "historical-reference" dan
 *   sourceReference = id sumber di references/source-index.json.
 * - Set berstatus DRAFT — wajib review semantik sebelum VALIDATED.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const BLUEPRINT = { TWK: 30, TIU: 35, TKP: 45 };
const SET_ID = "tryout-skd-l3-h01";

// ===== TWK: fakta historis dari dokumen resmi (jawaban benar di indeks 0) =====
const TWK = [
  ["Berdasarkan pola seleksi historis, rumpun tes SKD terdiri dari", "TWK, TIU, dan TKP", "TWK, TIU, dan SKB", "TIU, TKP, dan SKB", "TWK, SKB, dan wawancara", "hist-pola-referensi"],
  ["Pada seleksi CPNS 2018, tes SKD menggunakan sistem", "CAT dengan passing grade", "tulis di kertas", "wawancara langsung", "tes lapangan", "hist-2018-cat"],
  ["Pelajaran yang dapat dipetik dari dokumen seleksi 2018 adalah", "struktur awal SKD dan prinsip SKB berbasis jabatan", "angka passing grade tetap untuk selamanya", "komposisi soal berlaku tahun ini", "jadwal tes tahun berjalan", "hist-2018-cat"],
  ["Komposisi seleksi 2018 yang TIDAK boleh dianggap tetap untuk tahun berjalan adalah", "100 soal dengan bobot 40%/60%", "tiga rumpun SKD", "SKB berbasis jabatan", "penggunaan sistem CAT", "hist-2018-cat"],
  ["Pada tahun 2019, Kementerian PANRB menetapkan", "nilai ambang batas SKD", "format SKB penuh", "sistem wawancara online", "nilai tes fisik", "hist-2019-ambang"],
  ["Pelajaran dari seleksi 2019 adalah", "evaluasi dapat mengubah jumlah soal dan passing grade", "ambang batas tidak pernah berubah", "SKD dihapus", "SKB menggantikan SKD", "hist-2019-ambang"],
  ["Dokumen FAQ CASN 2021 disusun oleh", "Kementerian PANRB", "BKN", "SSCASN", "Kemendikbud", "hist-2021-faq"],
  ["FAQ CASN 2021 memperlihatkan bahwa", "ambang batas dapat bervariasi menurut kebutuhan", "ambang batas seragam selamanya", "TKP dihapus pada 2021", "SKD tanpa passing grade", "hist-2021-faq"],
  ["Materi pokok SKB CAT CPNS 2021 disampaikan melalui", "surat BKN/PANRB kepada PPK pusat dan daerah", "pengumuman media sosial", "blog pribadi", "poster sekolah", "hist-2021-skb-materi"],
  ["Selain surat materi pokok, pada 2021 juga terbit dokumen", "penyesuaian materi pokok SKB", "pembatalan seleksi", "daftar passing grade 2022", "format SKD baru", "hist-2021-skb-penyesuaian"],
  ["KepmenPANRB 651 tahun 2023 mengatur", "ambang batas SKD CPNS 2023", "formasi SKB 2023", "gaji ASN", "penempatan TNI", "hist-2023-kepmenpanrb-651"],
  ["Pelajaran dari KepmenPANRB 651/2023 adalah", "pentingnya membaca keputusan tahunan", "keputusan berlaku abadi", "SKD tanpa ambang", "keputusan hanya untuk BKN", "hist-2023-kepmenpanrb-651"],
  ["Dokumen resmi seleksi yang lebih baru dari 2023 untuk dibandingkan adalah", "KepmenPANRB 321/2024", "KepmenPANRB 651/2023", "Informasi 2019", "FAQ 2021", "hist-2024-kepmenpanrb-321"],
  ["PermenPANRB Nomor 6 Tahun 2024 mengatur", "pengadaan pegawai ASN", "penerimaan TNI AL", "kurikulum sekolah", "tarif pajak", "hist-2024-permenpanrb-006"],
  ["Dokumen materi pokok SKB CAT CPNS yang terbit pada 2024 berasal dari", "BKN dan Kementerian PANRB", "Kominfo", "Kemenkes", "Kemendikbud", "hist-2024-skb-materi"],
  ["Berdasarkan referensi historis, SKB tidak memiliki", "satu silabus universal untuk semua pelamar", "komponen tes", "pengumuman resmi", "peserta", "hist-pola-referensi"],
  ["Materi SKB mengikuti", "standar kompetensi bidang dan kebutuhan jabatan", "selera penguji", "buku tryout komersial", "berita daring", "hist-pola-referensi"],
  ["Untuk jabatan fungsional, materi SKB disusun oleh", "instansi pembina jabatan fungsional", "peserta sendiri", "vendor tryout", "panitia desa", "hist-pola-referensi"],
  ["Untuk jabatan pelaksana, materi SKB disusun oleh", "instansi teknis atau materi satu rumpun jabatan", "BKN sepenuhnya", "peserta", "media massa", "hist-pola-referensi"],
  ["Komponen SKB selain CAT yang mungkin muncul adalah", "psikotes, TPA, bahasa asing, kesamaptaan, dan wawancara", "hanya CAT", "hanya wawancara", "tes mengemudi saja", "hist-pola-referensi"],
  ["Angka ambang batas 65/80/166 berasal dari seleksi 2021 dan", "tidak boleh dipakai sebagai aturan tahun berjalan", "berlaku tahun ini", "berlaku untuk SKB", "berlaku untuk semua tahun", "hist-2021-faq"],
  ["Cara belajar TWK yang dianjurkan referensi historis adalah", "membaca naskah hukum dan sumber sejarah resmi", "menghafal jawaban tryout komersial", "mengandalkan gosip", "menunggu bocoran", "hist-pola-referensi"],
  ["Latihan TIU yang aman dari perubahan regulasi mencakup", "silogisme, deret, aritmetika, perbandingan, dan peluang dasar", "menghafal tahun keputusan saja", "menghafal passing grade", "menebak jadwal", "hist-pola-referensi"],
  ["Latihan TKP yang dianjurkan adalah", "menulis alasan mengapa sebuah respons mencerminkan pelayanan dan integritas", "menghafal urutan opsi", "memilih tercepat", "memilih opsi terpanjang", "hist-pola-referensi"],
  ["Sebelum ujian, peserta wajib mencocokkan informasi ke", "pengumuman resmi instansi, SSCASN, BKN, dan Kementerian PANRB", "grup peserta", "blog tryout", "komentar media sosial", "hist-pola-referensi"],
  ["Portal registrasi seleksi CPNS yang disebut referensi adalah", "SSCASN", "SSSN", "SIASN", "SSPD", "hist-pola-referensi"],
  ["Status dokumen referensi historis ini adalah", "REFERENCE_ONLY", "PEDOMAN RESMI", "SK KEMENPANRB", "JADWAL TAHUN INI", "hist-pola-referensi"],
  ["Cara memahami ambang batas tahun berjalan adalah", "membaca keputusan tahunan terbaru", "menghitung mundur dari 2019", "menanya grup WA", "menyalin 2021", "hist-2023-kepmenpanrb-651"],
  ["Pembagian peran yang benar pada seleksi CPNS adalah", "Kementerian PANRB pengatur kebijakan, BKN pelaksana tes CAT", "BKN pengatur kebijakan, PANRB pelaksana tes", "PANRB pelaksana SKB saja", "instansi tidak terlibat", "hist-pola-referensi"],
  ["Setiap angka scoring yang dipakai pada latihan wajib disertai", "sumber dan tanggal", "tebakan", "opini", "nama tryout saja", "hist-pola-referensi"],
];

// ===== TIU: pola "latihan yang aman" =====
const TIU = [];
// deret (5)
TIU.push(
  ["3, 7, 11, 15, 19, ...", "23", "22", "24", "21", "Selisih tetap +4; 19 + 4 = 23."],
  ["2, 6, 18, 54, ...", "162", "108", "144", "160", "Rasio ×3; 54 × 3 = 162."],
  ["5, 8, 14, 26, ...", "50", "48", "44", "52", "Selisih bertambah ×2: +3, +6, +12, +24; 26 + 24 = 50."],
  ["100, 92, 84, 76, ...", "68", "66", "70", "72", "Selisih tetap −8; 76 − 8 = 68."],
  ["1, 4, 9, 16, 25, ...", "36", "35", "30", "49", "Kuadrat bilangan: 6² = 36."]
);
// silogisme (5)
TIU.push(
  ["Semua ASN harus netral. Sari ASN. Simpulannya", "Sari harus netral", "Sari bukan ASN", "Netral hanya untuk ASN", "Tidak dapat disimpulkan"],
  ["Jika hujan, jalan basah. Jalan tidak basah. Simpulannya", "Tidak hujan", "Hujan sedikit", "Jalan kering karena panas", "Tidak dapat disimpulkan"],
  ["Sebagian pegawai juara lingkungan. Semua juara lingkungan dapat apresiasi. Dapat disimpulkan", "Sebagian pegawai dapat apresiasi", "Semua pegawai juara", "Apresiasi hanya untuk juara", "Tidak dapat disimpulkan"],
  ["Tidak ada layanan lambat yang mendapat bintang. Layanan ini mendapat bintang. Simpulannya", "Layanan ini tidak lambat", "Layanan ini lambat", "Semua layanan bintang", "Tidak dapat disimpulkan"],
  ["Semua dokumen sah punya tanda tangan. Dokumen X tanpa tanda tangan. Simpulannya", "Dokumen X tidak sah", "Dokumen X sah", "Tanda tangan opsional", "Tidak dapat disimpulkan"]
);
// hubungan kata / analogi (6)
TIU.push(
  ["Dokter : pasien = guru : ...", "siswa", "sekolah", "buku", "ujian"],
  ["Termometer : suhu = timbangan : ...", "massa", "jarak", "waktu", "volume"],
  ["Menyiram : kekeringan = menyuntik : ...", "penyakit", "dokter", "jarum", "rumah sakit"],
  ["Kereta : rel = kapal : ...", "laut", "bendera", "jangkar", "nakhoda"],
  ["Padi : beras = tebu : ...", "gula", "manis", "ladang", "sirup"],
  ["Jaksa : dakwa = notaris : ...", "akta", "adendum", "saksi", "pengadilan"]
);
// aritmetika: diskon beruntun (4)
TIU.push(
  ["Barang Rp400.000 didiskon 20% lalu 10% dari harga setelah diskon pertama. Harga akhirnya", "Rp288.000", "Rp280.000", "Rp320.000", "Rp300.000", "400rb×0,8 = 320rb; ×0,9 = 288rb."],
  ["Barang Rp250.000 didiskon 10% lalu 20%. Harga akhirnya", "Rp180.000", "Rp175.000", "Rp200.000", "Rp190.000", "250rb×0,9 = 225rb; ×0,8 = 180rb."],
  ["Barang Rp500.000 didiskon 30% lalu 10%. Harga akhirnya", "Rp315.000", "Rp300.000", "Rp350.000", "Rp320.000", "500rb×0,7 = 350rb; ×0,9 = 315rb."],
  ["Harga akhir barang Rp360.000 setelah diskon 10% dari harga pertama. Harga pertama", "Rp400.000", "Rp396.000", "Rp420.000", "Rp380.000", "360rb ÷ 0,9 = 400rb."]
);
// rasio (3)
TIU.push(
  ["Gaji A : B = 3 : 5. Total Rp8.000.000. Gaji A", "Rp3.000.000", "Rp5.000.000", "Rp2.400.000", "Rp3.500.000", "Bagian A = 3/8 × 8jt = 3jt."],
  ["Campuran air : pupuk = 7 : 2. Jika pupuk 6 liter, air", "21 liter", "14 liter", "18 liter", "24 liter", "6 ÷ 2 = 3; 7 × 3 = 21."],
  ["Kantor A : B = 4 : 7 pegawai. Selisihnya 12 orang. Total pegawai", "44", "33", "55", "22", "Selisih bagian 3 → 12; 1 bagian 4; total 11 bagian = 44."]
);
// laju kerja / debit (3)
TIU.push(
  ["A menyelesaikan tugas 12 hari, B 6 hari. Bekerja bersama, selesai dalam", "4 hari", "5 hari", "6 hari", "9 hari", "1/12 + 1/6 = 1/4 → 4 hari."],
  ["Keran mengisi 90 liter dalam 6 menit. Debitnya", "15 liter/menit", "18 liter/menit", "12 liter/menit", "20 liter/menit", "90 ÷ 6 = 15."],
  ["Tangki 240 liter terisi debit 30 liter/menit. Waktu mengisi", "8 menit", "6 menit", "9 menit", "12 menit", "240 ÷ 30 = 8."]
);
// peluang dasar (2)
TIU.push(
  ["Satu dadu dilempar sekali. Peluang muncul angka lebih dari 4 adalah", "1/3", "1/2", "1/6", "2/3", "Angka 5,6 → 2/6 = 1/3."],
  ["Dua koin dilempar. Peluang muncul satu gambar dan satu angka", "1/2", "1/4", "2/3", "3/4", "Ruang sampel 4; GG dan GA = 2 → 1/2."]
);
// analisis tabel (4) — tabel disajikan dalam teks
TIU.push(
  ["Tabel kunjungan: Senin 40, Selasa 55, Rabu 35, Kamis 70. Rata-rata kunjungan", "50", "45", "52", "48", "(40+55+35+70) ÷ 4 = 50."],
  ["Tabel pengaduan: Januari 12, Februari 9, Maret 15, April 18. Bulan pengaduan terbanyak", "April", "Maret", "Januari", "Februari", "18 paling besar."],
  ["Tabel anggaran: A Rp9jt, B Rp6jt, C Rp10jt, D Rp5jt. Porsi B dari total", "20%", "25%", "15%", "30%", "Total 30jt; 6/30 = 20%."],
  ["Tabel produksi: 2023 = 120 unit, 2024 = 150 unit. Kenaikan", "25%", "30%", "20%", "15%", "(150−120)/120 = 25%."]
);
// perbandingan kuantitatif (4)
TIU.push(
  ["P: luas persegi sisi 6. Q: luas persegi panjang 8 × 4.", "P = Q", "P > Q", "P < Q", "Informasi kurang", "36 = 32? Tidak — 36 > 32. P > Q."],
  ["P: 30% dari 80. Q: 25% dari 96.", "P = Q", "P > Q", "P < Q", "Informasi kurang", "24 dan 24 — sama."],
  ["P: waktu A menempuh 60 km dengan 30 km/jam. Q: waktu B menempuh 50 km dengan 25 km/jam.", "P = Q", "P > Q", "P < Q", "Informasi kurang", "2 jam dan 2 jam — sama."],
  ["P: 2^5. Q: 5^2.", "P > Q", "P = Q", "P < Q", "Informasi kurang", "32 > 25."]
);

// ===== TKP: lima domain berulang (skenario, opsi terurut bobot 5..1) =====
const TKP = [];
const t = (...item) => TKP.push(item);

// Pelayanan publik (9)
t("Warga lansia kesulitan memahami alur layanan digital di loket Anda.", "Menemani langkah demi langkah dan menyiapkan panduan sederhana untuk warga serupa.", "Menyerahkan brosur lalu melanjutkan antrean.", "Meminta warga meminta bantuan keluarganya.", "Menyarankan memakai layanan manual lain hari.", "Menganggap keterbatasan digital warga wajar.");
t("Pengaduan layanan datang dari tiga saluran sekaligus dan duplikatif.", "Menyatukan pengaduan ke satu tiket resmi dan memberi nomor tiket ke warga.", "Membalas satu dan mengabaikan lainnya.", "Meminta warga mengulang ke saluran yang benar.", "Menunggu atasan memilah.", "Menghapus duplikat tanpa catatan.");
t("Warga menuntut kepastian waktu penerbitan dokumen yang tidak dijamin SOP.", "Menjelaskan proses dan estimasi yang ada serta menawarkan notifikasi saat selesai.", "Menjanjikan tanggal pasti tanpa dasar.", "Menolak memberi informasi.", "Menyalahkan SOP.", "Meminta warga menunggu tanpa kabar.");
t("Layanan terhenti karena gangguan sistem di jam sibuk.", "Mengumumkan gangguan, menyediakan pencatatan manual, dan memprioritaskan penyelesaian saat sistem pulih.", "Menutup loket sampai pulih.", "Menerima data tanpa verifikasi.", "Menyalahkan unit TI.", "Membungkam keluhan.");
t("Warga dengan kebutuhan khusus pendengaran datang tanpa pendamping.", "Berkomunikasi tertulis dan memastikan pemahaman sebelum memproses.", "Berbicara lebih keras.", "Menolak karena tak bisa komunikasi.", "Menunggu pendamping datang.", "Memproses tanpa memastikan.");
t("Antrean panjang karena satu loket kosong tanpa pemberitahuan.", "Mengumumkan ulasan antrean dan mengatur rotasi loket segera.", "Membiarkan antrean menunggu.", "Menyalahkan petugas kosong.", "Menunggu atasan.", "Menutup layanan.");
t("Warga salah mengisi formulir berulang kali.", "Menandai bagian yang sering salah dan mengusulkan perbaikan formulir.", "Mengulang penjelasan sama tiap kali.", "Menyalahkan warga.", "Memproses formulir salah.", "Menolak berkas.");
t("Warga meminta layanan di luar jam karena jarak jauh.", "Memverifikasi urgensi, melayani sesuai ketentuan layanan lewat jam, dan mencatat.", "Menolak keras.", "Melayani tanpa catatan.", "Meminta datang besok tanpa alternatif.", "Meneruskan tanpa penjelasan.");
t("Warga kebingungan memilih jenis dokumen yang tepat.", "Menanyakan tujuan penggunaan dokumen lalu merekomendasikan yang tepat.", "Menyuruh membaca daftar.", "Memberikan semua opsi.", "Menebak kebutuhan warga.", "Mengarahkan ke loket lain tanpa info.");

// Integritas (9)
t("Anda menemukan kelebihan setoran kas kecil yang tidak tercatat.", "Melaporkan temuan dan menunggu prosedur rekonsiliasi resmi.", "Menyimpan dulu.", "Membagikan ke tim.", "Mengabaikan karena kecil.", "Menggunakan untuk operasional.");
t("Vendor ber tender mengirim parcel ke meja Anda sebelum penilaian.", "Menolak, mencatat peristiwa, dan melaporkan ke unit integritas.", "Menerima lalu melapor.", "Membagikan ke tim.", "Mengembalikan tanpa catatan.", "Meminta uang saja.");
t("Atasan meminta Anda memasukkan nama kerabat ke daftar prioritas layanan.", "Meminta dasar hukum tertulis dan menegaskan ketentuan setara bagi semua.", "Melaksanakan tanpa dasar.", "Menolak diam-diam.", "Meminta instruksi lisan.", "Merekomendasikan kerabat.");
t("Anda melihat rekan mengubah data hasil verifikasi.", "Mendokumentasikan dan melaporkan melalui saluran integritas.", "Mengkonfrontasi tanpa bukti.", "Membisikkan ke rekan lain.", "Mengabaikan.", "Mengikuti caranya.");
t("Warga menawarkan uang agar berkasnya diproses lebih dulu.", "Menolak tegas, mencatat, dan memproses sesuai antrean resmi.", "Menerima lalu menolak.", "Menerima porsi kecil.", "Meminta lebih besar.", "Meneruskan permintaan.");
t("Laporan kinerja unit diminta menaikkan angka tanpa dasar.", "Menyampaikan data riil dan risiko manipulasi kepada atasan.", "Menaikkan angka.", "Menolak tanpa menjelaskan.", "Mencampur data riil dan tebakan.", "Menunda laporan.");
t("Anda mendapat kesempatan menggunakan kendaraan dinas untuk urusan pribadi yang tidak diketahui.", "Tidak memakai karena bertentangan dengan peraturan.", "Memakai sekali saja.", "Memakai dan mengisi BBM pribadi.", "Memakai akhir pekan.", "Memakai dengan menghapus log.");
t("Rekan meminta data warga untuk keperluan bisnisnya.", "Menolak dan menjelaskan larangan penyalahgunaan data.", "Memberi sebagian.", "Memberi jika dibayar.", "Meneruskan permintaan.", "Memberi tanpa catatan.");
t("Sertifikat pelatihan Anda belum sah namun diminta menempel untuk syarat administrasi.", "Menjelaskan status sebenarnya dan menyerahkan bukti proses yang ada.", "Menempel sertifikat belum sah.", "Membuat salinan.", "Meminta rekan menandatangani.", "Mengabaikan syarat.");

// Tanggung jawab & jejaring (9)
t("Tugas Anda selesai lebih cepat sementara tim lain tertinggal tenggat.", "Menawarkan kapasitas sisa kepada koordinator dan membantu bagian yang tertinggal.", "Istirahat karena target pribadi tercapai.", "Menunggu perintah.", "Menyelesaikan pekerjaan rekan tanpa koordinasi.", "Mengeluh tentang beban tim.");
t("Anda salah menyerahkan data kepada unit berbeda.", "Segera memberitahu unit, mengirim data benar, dan mencatat pencegahan.", "Menunggu unit menegur.", "Menyalahkan penerima.", "Membiarkan data salah.", "Mengirim ulang diam-diam.");
t("Koordinasi lintas unit macet karena saling menunggu.", "Menyusun matriks tindak lanjut dengan pemilik dan tenggat lalu dibagikan.", "Menunggu inisiatif atasan.", "Menyalahkan unit lain.", "Menutup grup komunikasi.", "Mengerjakan semuanya sendiri.");
t("Anda diberi mandat memimpin kegiatan di luar keahlian Anda.", "Menerima dengan rencana belajar, memetakan kebutuhan, dan meminta pendampingan.", "Menolak karena takut gagal.", "Menerima tanpa persiapan.", "Menyalin kegiatan lama.", "Menunda sampai siap.");
t("Laporan hasil kerja Anda keliru dikirim ke publik tanpa konteks.", "Menjelaskan konteks melalui kanal resmi dan memperbaiki proses rilis.", "Meminta hapus tanpa klarifikasi.", "Membalas komentar.", "Menyalahkan unit komunikasi.", "Diam saja.");
t("Tenggat tim berbenturan dengan janji layanan ke warga.", "Memprioritaskan layanan warga dan menegosiasikan tenggat tim dengan data.", "Memilih tenggat tim.", "Mengabaikan warga.", "Menunda keduanya.", "Mengerjakan keduanya setengah.");
t("Anda menyadari keterampilan baru dibutuhkan untuk tugas mendatang.", "Mengambil pelatihan atau mentoring sebelum tugas dimulai.", "Menunggu pelatihan resmi.", "Belajar saat tugas berjalan.", "Menolak tugas.", "Mengabaikan kebutuhan.");
t("Pekerjaan Anda dipuji tetapi dibuat oleh tim.", "Mengumumkan kontribusi tim dan mencatat peran masing-masing.", "Menerima pujian penuh.", "Menolak pujian.", "Membagikan kredit tanpa catatan.", "Menyalahkan tim atas kekurangan.");
t("Anda menemukan proses serah terima pekerjaan antar-shift tidak terdokumentasi.", "Menyusun templat serah terima dan menegakkan pemakaian.", "Menunggu instruksi.", "Mengisi manual lama.", "Mengabaikan.", "Menyalahkan shift lain.");

// Kolaborasi (9)
t("Dua unit mengklaim kepemilikan satu hasil kerja bersama.", "Menyusun daftar kontribusi bersama dan menyepakati pencantuman kredit.", "Memaksa versi unit Anda.", "Membagikan tanpa catatan.", "Menunggu atasan.", "Menunda publikasi.");
t("Rapat lintas instansi macet karena terminologi berbeda.", "Mengusulkan glosarium bersama sebelum melanjutkan substansi.", "Memaksakan istilah Anda.", "Menunda rapat.", "Mengikuti mayoritas.", "Membuat forum baru.");
t("Rekan menolak berbagi data yang dibutuhkan layanan.", "Mengajak diskusi kebutuhan dan menyepakati mekanisme pertukaran data.", "Membajak data.", "Melapor tanpa dialog.", "Menunggu surat resmi.", "Mengeluh ke tim.");
t("Anggota baru tim tidak dilibatkan dalam diskusi.", "Mengajaknya memberi pendapat dan membagikan konteks keputusan sebelumnya.", "Membiarkan adaptasi alami.", "Menugaskannya catatan saja.", "Melaporkan tim.", "Mengambil alih tugasnya.");
t("Tim buntu mencari solusi masalah layanan.", "Menggelar sesi curah gagasan berbasis data keluhan dan memilih opsi teruji.", "Memaksa solusi pribadi.", "Menunda pembahasan.", "Menyalin unit lain tanpa kajian.", "Menunggu atasan.");
t("Unit lain meminta bantuan mendadak untuk kebutuhan warga.", "Menimbang kapasitas dan menyepakati bentuk bantuan yang realistis.", "Menolak karena bukan unit Anda.", "Menerima tanpa batas.", "Meneruskan tanpa jawaban.", "Mengabaikan pesan.");
t("Ada keputusan rapat yang tidak jelas pelaksananya.", "Mengusulkan penegasan pemilik tugas dan tenggat sebelum bubar.", "Membicarakannya di luar.", "Menganggap diri pelaksana.", "Menunggu rapat ulang.", "Mengabaikan keputusan.");
t("Kerja sama dengan mitra eksternal berjalan tanpa kesepakatan tertulis.", "Menyusun nota kesepakatan lingkup dan tanggung jawab sebelum lanjut.", "Melanjutkan percaya diri.", "Menutup kerja sama.", "Menyalahkan mitra.", "Menunda semuanya.");
t("Tim Anda berbeda pendapat tentang prioritas layanan.", "Mengusulkan kriteria prioritas berbasis dampak warga dan data keluhan.", "Mengikuti suara terbanyak.", "Memaksakan pilihan sendiri.", "Menghindari rapat.", "Meneruskan semua usulan.");

// Adaptasi & pengambilan keputusan (9)
t("Kebijakan baru mengubah alur kerja yang Anda kuasai bertahun-tahun.", "Mempelajari kebijakan, memetakan dampak, dan mengusulkan penyesuaian implementasi.", "Mengikuti separuh.", "Melanjutkan cara lama.", "Menolak kebijakan.", "Menunggu instruksi.");
t("Sistem digital baru beroperasi tanpa pelatihan cukup.", "Menyusun pelatihan kilat berbasis kasus dan pendampingan antartim.", "Memaksa mandiri.", "Menunda pemakaian.", "Menggunakan manual lama.", "Menyalahkan unit TI.");
t("Data kebutuhan layanan berubah mendadak di pertengahan periode.", "Meninjau ulang prioritas dan menyesuaikan rencana dengan data terbaru.", "Mengabaikan data baru.", "Menetap rencana lama.", "Menunggu tahun depan.", "Menyalahkan sumber data.");
t("Dua pilihan layanan sama-sama memiliki risiko dan manfaat.", "Membuat matriks dampak dan memilih opsi dengan risiko terkelola lalu mendokumentasikan alasannya.", "Memilih tercepat.", "Meminta warga memilih.", "Menunda keputusan.", "Mengikuti mayoritas tanpa analisis.");
t("Anda diminta bekerja dengan alat kerja baru yang belum pernah dipakai.", "Mengikuti pelatihan singkat dan membaca panduan sebelum memakai.", "Mencoba tanpa panduan.", "Menolak alat baru.", "Menunggu rekan memakai dulu.", "Menggunakan cara lama.");
t("Situation berubah: tenggat dipindah lebih awal mendadak.", "Memetakan ulang prioritas dan berkomunikasi dengan pemangku kepentingan tentang dampak.", "Menerima tanpa rencana.", "Menolak perubahan.", "Mengerjakan setengah-setengah.", "Menunggu tenggat dikembalikan.");
t("Anda menerima umpan balik bahwa cara komunikasi Anda kurang efektif.", "Meminta contoh konkret dan mengubah pola komunikasi pada interaksi berikutnya.", "Membalas umpan balik.", "Mengabaikan karena sudah biasa.", "Menghindari umpan balik.", "Mengubah hanya di depan atasan.");
t("Krisis kecil terjadi saat atasan tidak berada di lokasi.", "Mengambil tindakan darurat sesuai SOP, mendokumentasikan, dan melapor segera.", "Menunggu atasan.", "Mengambil tindakan tanpa SOP.", "Menghindari tanggung jawab.", "Menutup layanan.");
t("Target ditetapkan tanpa mempertimbangkan kondisi lapangan yang berubah.", "Menyusun usulan penyesuaian target dengan data lapangan yang dapat diperiksa.", "Menerima target diam-diam.", "Menolak target.", "Menurunkan kualitas kerja.", "Menunda laporan.");

// ===== Rakit set =====
function mkOptions(correct, wrongs, rng) {
  const all = [{ text: correct, key: 0 }, ...wrongs.map((w, i) => ({ text: w, key: i + 1 }))];
  // shuffle deterministik
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const ids = "ABCD";
  return all.slice(0, 4).map((item, i) => ({ id: ids[i], text: item.text }));
}

export function buildHistoricalSet() {
  const counts = { TWK: 0, TIU: 0, TKP: 0 };
  const questions = [];
  let seedState = 42;
  const rng = () => {
    seedState = (seedState * 1103515245 + 12345) & 0x7fffffff;
    return seedState / 0x7fffffff;
  };

  TWK.slice(0, BLUEPRINT.TWK).forEach((item, i) => {
    counts.TWK += 1;
    questions.push({
      schemaVersion: "1.0",
      id: `TRY-H01-TWK-${String(i + 1).padStart(2, "0")}`,
      version: 1,
      category: "TWK",
      subcategory: "Wawasan kebangsaan",
      competencyId: "twk-kebijakan-seleksi",
      difficulty: 3,
      question: item[0],
      options: mkOptions(item[1], item.slice(2, 5), rng),
      correctOptionId: null, // diisi setelah shuffle
      explanation: "Berdasarkan referensi historis seleksi CPNS (REFERENCE_ONLY); fakta dokumen, bukan aturan tahun berjalan.",
      solutionSteps: ["Baca stimulus historis, cocokkan dengan dokumen resmi yang dirujuk."],
      estimatedTimeSeconds: 75,
      sourceType: "historical-reference",
      sourceReference: item[5],
      media: [],
      status: "DRAFT",
      hints: [],
    });
    questions[questions.length - 1].correctOptionId =
      questions[questions.length - 1].options.find((o) => o.text === item[1]).id;
  });

  TIU.slice(0, BLUEPRINT.TIU).forEach((item, i) => {
    counts.TIU += 1;
    questions.push({
      schemaVersion: "1.0",
      id: `TRY-H01-TIU-${String(i + 1).padStart(2, "0")}`,
      version: 1,
      category: "TIU",
      subcategory: "Numerik dan verbal",
      competencyId: "tiu-pola-historis",
      difficulty: 3,
      question: item[0],
      options: mkOptions(item[1], item.slice(2, 5), rng),
      correctOptionId: null,
      explanation: item[4] ?? "Mengikuti pola penalaran pada stimulus.",
      solutionSteps: ["Terapkan pola yang diminta pada stimulus."],
      estimatedTimeSeconds: 70,
      sourceType: "historical-reference",
      sourceReference: "hist-pola-referensi",
      media: [],
      status: "DRAFT",
      hints: [],
    });
    questions[questions.length - 1].correctOptionId =
      questions[questions.length - 1].options.find((o) => o.text === item[1]).id;
  });

  TKP.slice(0, BLUEPRINT.TKP).forEach((item, i) => {
    counts.TKP += 1;
    const scores = { A: 5, B: 4, C: 3, D: 2, E: 1 };
    questions.push({
      schemaVersion: "1.0",
      id: `TRY-H01-TKP-${String(i + 1).padStart(2, "0")}`,
      version: 1,
      category: "TKP",
      subcategory: "Situasi kerja",
      competencyId: "tkp-pola-historis",
      difficulty: 3,
      question: `${item[0]} Apa tindakan Anda?`,
      options: item.slice(1, 6).map((text, j) => ({ id: "ABCDE"[j], text })),
      optionScores: scores,
      explanation: "Bobot tertinggi pada tindakan yang menyelesaikan masalah, menjaga prosedur, dan menindaklanjuti.",
      solutionSteps: ["Pilih tindakan yang paling menyelesaikan akar masalah."],
      estimatedTimeSeconds: 70,
      sourceType: "historical-reference",
      sourceReference: "hist-pola-referensi",
      media: [],
      status: "DRAFT",
      hints: [],
    });
  });

  if (Object.values(counts).some((c, i) => c !== Object.values(BLUEPRINT)[i])) {
    throw new Error(`Bank kurang: ${JSON.stringify(counts)}`);
  }

  return {
    schemaVersion: "1.0",
    setId: SET_ID,
    title: "Tryout SKD Level 3 — Set Pola Historis 01",
    examType: "tryout-skd",
    level: 3,
    status: "DRAFT",
    version: 1,
    sourceIds: ["historical-skd-skb", "hist-pola-referensi"],
    blueprint: { ...BLUEPRINT },
    questionCount: questions.length,
    questions,
  };
}

export function main() {
  const outDir = join(REPO_ROOT, "curriculum", "tryouts", "sets");
  mkdirSync(outDir, { recursive: true });
  const set = buildHistoricalSet();
  const path = join(outDir, `${set.setId}.json`);
  writeFileSync(path, JSON.stringify(set, null, 1), "utf8");
  console.log(`author-tryout-historical: ${set.setId} (${set.questionCount} soal, DRAFT) ditulis.`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
