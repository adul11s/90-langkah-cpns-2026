/**
 * Bank editorial Tryout SKD Level 1 Set 02.
 *
 * Semua soal di sini original-practice: bukan kisi-kisi resmi dan tidak
 * membawa klaim ambang kelulusan. Set ditulis sebagai snapshot editorial agar
 * bisa direview dan direproduksi tanpa menyalin attempt peserta.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const OUT = join(REPO_ROOT, "curriculum", "tryouts", "sets", "tryout-skd-l1-s02.json");
const LETTERS = ["A", "B", "C", "D"];
const TKP_LETTERS = ["A", "B", "C", "D", "E"];

const TWK = [
  ["Sikap yang paling mencerminkan sila pertama saat tetangga merayakan hari besar agamanya adalah", "memberi ruang beribadah dan menjaga ketertiban bersama", ["memaksa mengikuti perayaan", "melarang kegiatan tanpa alasan", "menganggap keyakinan lain tidak penting"], "Toleransi menjaga kebebasan beragama sekaligus ketertiban lingkungan."],
  ["Musyawarah dalam rapat warga sebaiknya dilakukan dengan", "mendengar alasan peserta sebelum menyepakati keputusan", ["memotong pendapat yang berbeda", "memaksakan suara ketua", "menghindari keputusan apa pun"], "Musyawarah menuntut pertukaran alasan dan keputusan yang dapat dipertanggungjawabkan."],
  ["Contoh perilaku yang mengutamakan persatuan di tempat kerja adalah", "membagi informasi penting kepada anggota tim lintas bagian", ["menyimpan informasi untuk diri sendiri", "membentuk kelompok berdasarkan asal daerah", "menyalahkan bagian lain di depan umum"], "Kolaborasi lintas bagian mencegah kepentingan kelompok mengalahkan tujuan bersama."],
  ["Keadilan sosial dalam pembagian bantuan ditunjukkan dengan", "menggunakan kriteria kebutuhan yang diumumkan kepada penerima", ["mendahulukan kerabat petugas", "membagi sama rata tanpa melihat kebutuhan", "memberi bantuan kepada orang yang paling dikenal"], "Keadilan memerlukan kriteria yang relevan, transparan, dan dapat diterapkan kepada semua penerima."],
  ["Makna Bhinneka Tunggal Ika dalam kegiatan sekolah adalah", "bekerja sama tanpa menghapus perbedaan identitas", ["meminta semua siswa mengikuti satu budaya", "menghindari teman yang berbeda", "mengutamakan kelompok mayoritas"], "Persatuan Indonesia tidak berarti menyeragamkan identitas warga."],
  ["Sikap bela negara dalam pekerjaan sipil dapat diwujudkan dengan", "memberikan layanan jujur dan menjaga kepentingan publik", ["membela instansi dalam semua keadaan", "menyebarkan informasi yang belum dicek", "menolak kritik dari masyarakat"], "Pengabdian yang jujur dan bertanggung jawab merupakan bentuk bela negara nonmiliter."],
  ["Jika menemukan berita yang berpotensi memecah warga, langkah awal yang tepat adalah", "memeriksa sumber dan konteks sebelum membagikannya", ["meneruskan agar warga waspada", "menghapus semua komentar", "mempercayai judul berita saja"], "Verifikasi mengurangi risiko disinformasi dan konflik berbasis informasi palsu."],
  ["Kepentingan umum dalam pelayanan publik berarti", "keputusan diarahkan pada manfaat warga sesuai aturan", ["petugas bebas memilih penerima manfaat", "pemohon yang dekat dengan petugas didahulukan", "kecepatan selalu lebih penting daripada ketepatan"], "Pelayanan publik harus menggabungkan manfaat, aturan, dan perlakuan yang adil."],
  ["Hubungan hak dan kewajiban warga negara yang tepat adalah", "menikmati hak sambil menghormati hak orang lain", ["hak boleh digunakan tanpa batas", "kewajiban hanya berlaku bagi pejabat", "hak gugur jika pernah melakukan kesalahan kecil"], "Hak tidak boleh digunakan untuk merugikan hak warga lain."],
  ["Sikap terhadap produk budaya daerah lain yang sesuai persatuan adalah", "mempelajarinya dengan hormat tanpa merendahkan budaya sendiri", ["menganggap budaya sendiri paling unggul", "menolak semua budaya luar daerah", "meniru tanpa memahami maknanya"], "Apresiasi budaya memperkuat persatuan bila dilakukan dengan hormat dan tidak merendahkan."],
  ["Dalam pemilihan ketua kelas, penerapan demokrasi yang sehat adalah", "memilih berdasarkan program dan memberi kesempatan semua calon menjelaskan", ["memilih karena tekanan teman", "melarang calon berbeda pendapat", "mengubah hasil setelah penghitungan"], "Demokrasi membutuhkan pilihan yang bebas, informasi yang cukup, dan hasil yang dihormati."],
  ["Pancasila sebagai pandangan hidup berarti", "nilai Pancasila menjadi pedoman dalam mengambil keputusan", ["Pancasila hanya dibaca saat upacara", "semua keputusan harus sama bentuknya", "nilai Pancasila berlaku hanya di sekolah"], "Pandangan hidup berfungsi sebagai pedoman perilaku, bukan sekadar simbol."],
  ["Saat kepentingan pribadi bertentangan dengan tugas, pegawai sebaiknya", "mengungkapkan konflik kepentingan dan mengikuti prosedur", ["menyembunyikannya selama hasilnya baik", "meminta rekan menandatangani diam-diam", "mendahulukan kepentingan keluarga"], "Pengungkapan konflik kepentingan menjaga integritas dan memungkinkan pengambilan keputusan yang objektif."],
  ["Gotong royong berbeda dari kerja paksa karena gotong royong", "dilakukan secara sukarela untuk kepentingan bersama", ["selalu dipimpin pejabat", "wajib menghasilkan imbalan", "hanya boleh dilakukan oleh warga setempat"], "Unsur sukarela dan tujuan bersama menjadi ciri utama gotong royong."],
  ["Jika aturan antrean berlaku bagi semua pemohon, petugas seharusnya", "menerapkannya konsisten sambil memberi bantuan akses yang dibutuhkan", ["melayani kenalan lebih dahulu", "mengabaikan pemohon yang lambat", "mengubah antrean berdasarkan tekanan"], "Kesetaraan prosedur tetap dapat disertai akomodasi yang wajar bagi kebutuhan akses."],
  ["Contoh tanggung jawab terhadap lingkungan adalah", "mengurangi sampah dan melaporkan pencemaran melalui kanal resmi", ["membuang sampah saat tidak ada petugas", "menunggu orang lain bertindak", "menyebarkan foto tanpa laporan"], "Tanggung jawab lingkungan membutuhkan tindakan nyata dan pelaporan yang dapat ditindaklanjuti."],
  ["Bahasa Indonesia dalam pelayanan publik digunakan untuk", "memastikan informasi dapat dipahami warga secara luas", ["menghapus bahasa daerah", "membuat istilah sesulit mungkin", "membatasi layanan bagi pendatang"], "Bahasa negara menjadi sarana komunikasi publik, tanpa harus merendahkan bahasa daerah."],
  ["Sikap yang mencerminkan kemanusiaan saat terjadi bencana adalah", "menolong korban berdasarkan kebutuhan tanpa membeda-bedakan asalnya", ["memprioritaskan kelompok sendiri", "menunggu imbalan", "mengambil bantuan untuk keluarga"], "Kemanusiaan menempatkan keselamatan dan kebutuhan korban di atas identitas kelompok."],
  ["Kebebasan berpendapat yang bertanggung jawab ditunjukkan dengan", "menyampaikan kritik berbasis fakta tanpa penghinaan", ["menyerang pribadi lawan", "menyebarkan tuduhan anonim", "menghapus pendapat yang tidak disukai"], "Kritik tetap bebas, tetapi harus menghormati martabat dan hak orang lain."],
  ["Pemerintahan yang transparan membantu warga karena", "alasan dan penggunaan sumber daya dapat diperiksa", ["semua keputusan harus dipublikasikan tanpa batas", "petugas tidak perlu menjelaskan tindakan", "data pribadi boleh dibuka seluruhnya"], "Transparansi berarti keterbukaan yang relevan dengan tetap melindungi data yang memang wajib dirahasiakan."],
  ["Ketika pendapat minoritas berbeda dari keputusan rapat, sikap yang tepat adalah", "mencatat keberatan dan menjalankan keputusan yang sah", ["membungkam keberatan", "membatalkan rapat tanpa alasan", "mengucilkan pengusul"], "Perbedaan pendapat tetap dihormati melalui pencatatan dan proses yang sah."],
  ["Nasionalisme yang sehat ditunjukkan dengan", "mencintai Indonesia sambil menghormati bangsa lain", ["menganggap bangsa lain lebih rendah", "menolak kerja sama internasional", "menutup diri dari pengetahuan baru"], "Nasionalisme tidak membutuhkan kebencian atau penolakan terhadap kerja sama."],
  ["Dalam menyikapi perbedaan pilihan politik di keluarga, seseorang sebaiknya", "mendengar pendapat dan menjaga hubungan tanpa memaksakan pilihan", ["memutus komunikasi", "menyebarkan pilihan anggota keluarga", "menganggap perbedaan sebagai pengkhianatan"], "Demokrasi membutuhkan penghormatan terhadap pilihan yang berbeda."],
  ["Peraturan yang baik harus dilaksanakan dengan", "konsisten, dapat dijelaskan, dan tidak diskriminatif", ["berubah sesuai kedekatan", "hanya berlaku bagi warga biasa", "dirahasiakan dari semua pihak"], "Konsistensi dan nondiskriminasi menjaga kepercayaan terhadap aturan."],
  ["Jika pelayanan digital tidak dapat diakses sebagian warga, penyelenggara sebaiknya", "menyediakan bantuan atau kanal alternatif yang setara", ["memaksa semua warga memakai aplikasi", "menghentikan layanan tatap muka", "menyalahkan pengguna"], "Inklusi layanan memastikan transformasi digital tidak menghilangkan akses warga."],
  ["Lambang negara digunakan secara tepat ketika", "dipasang sesuai ketentuan dan diperlakukan dengan hormat", ["diubah untuk promosi pribadi", "dipakai untuk menghina kelompok", "diletakkan sembarangan"], "Lambang negara memiliki kedudukan yang harus dihormati dalam penggunaannya."],
  ["Sikap antikorupsi paling sederhana di lingkungan kerja adalah", "menolak pemberian yang terkait keputusan dan mencatatnya sesuai prosedur", ["menerima jika nilainya kecil", "menyimpan pemberian tanpa memberi tahu", "meminta imbalan secara halus"], "Integritas diuji dari penolakan terhadap keuntungan pribadi yang terkait jabatan."],
  ["Persatuan dalam ruang digital dapat dijaga dengan", "mengoreksi informasi secara sopan dan tidak ikut menghasut", ["membalas penghinaan dengan hinaan", "membagikan konten provokatif", "menganggap semua kritik sebagai musuh"], "Etika digital menjaga perbedaan tetap berada dalam ruang dialog yang aman."],
  ["Ketika dua warga berselisih soal penggunaan fasilitas umum, langkah pertama yang adil adalah", "mendengar kedua pihak dan memeriksa aturan penggunaan", ["memihak yang lebih tua", "menutup fasilitas selamanya", "meminta salah satu mengalah tanpa pemeriksaan"], "Penyelesaian yang adil perlu fakta, aturan, dan kesempatan bicara yang seimbang."],
  ["Makna persamaan kedudukan warga di hadapan hukum adalah", "status sosial tidak boleh menentukan perlakuan hukum", ["semua perkara harus diberi hukuman sama", "pejabat selalu kebal", "orang miskin tidak perlu prosedur"], "Persamaan di hadapan hukum berarti prosedur dan pertanggungjawaban tidak dibedakan oleh status."],
];

const TIU = [
  ["24% dari 250 adalah", "60", ["50", "64", "75"], "24/100 × 250 = 60."],
  ["Tiga perlima dari 180 adalah", "108", ["96", "105", "120"], "3/5 × 180 = 108."],
  ["Harga Rp250.000 mendapat diskon tunggal 20%. Harga setelah diskon adalah", "Rp200.000", ["Rp180.000", "Rp205.000", "Rp220.000"], "Diskon = 20% × Rp250.000 = Rp50.000; harga akhir Rp200.000."],
  ["Barang dibeli Rp160.000 dan dijual Rp200.000. Persentase untungnya adalah", "25%", ["20%", "30%", "40%"], "Untung Rp40.000; Rp40.000/Rp160.000 × 100% = 25%."],
  ["Rata-rata 72, 68, 80, dan 60 adalah", "70", ["68", "72", "75"], "Jumlahnya 280 dan 280 ÷ 4 = 70."],
  ["Perbandingan A:B = 2:3 dan jumlahnya 75. Nilai A adalah", "30", ["25", "35", "45"], "Satu bagian = 75 ÷ 5 = 15; A = 2 × 15 = 30."],
  ["Pak R menyelesaikan pekerjaan dalam 12 hari dan Pak S dalam 18 hari. Jika bekerja bersama, waktunya adalah", "7,2 hari", ["6 hari", "8 hari", "9 hari"], "Laju gabungan 1/12 + 1/18 = 5/36; waktu = 36/5 = 7,2 hari."],
  ["Enam pekerja menyelesaikan tugas dalam 15 hari. Dengan laju sama, sepuluh pekerja memerlukan", "9 hari", ["6 hari", "10 hari", "12 hari"], "Total 6 × 15 = 90 orang-hari; 90 ÷ 10 = 9 hari."],
  ["Air mengalir 24 liter per menit selama 25 menit. Volume airnya", "600 liter", ["480 liter", "625 liter", "720 liter"], "Volume = 24 × 25 = 600 liter."],
  ["Jarak 180 km ditempuh dalam 3 jam. Kecepatan rata-ratanya", "60 km/jam", ["45 km/jam", "54 km/jam", "90 km/jam"], "Kecepatan = 180 ÷ 3 = 60 km/jam."],
  ["Deret 4, 9, 14, 19, ... memiliki suku berikutnya", "24", ["21", "23", "25"], "Selisihnya selalu 5; 19 + 5 = 24."],
  ["Deret 2, 6, 18, 54, ... memiliki suku berikutnya", "162", ["108", "144", "216"], "Setiap suku dikali 3; 54 × 3 = 162."],
  ["Deret 81, 27, 9, 3, ... memiliki suku berikutnya", "1", ["0", "2", "6"], "Setiap suku dibagi 3; 3 ÷ 3 = 1."],
  ["Deret 1, 4, 9, 16, ... memiliki suku berikutnya", "25", ["20", "24", "30"], "Suku-sukunya adalah kuadrat 1, 2, 3, 4, lalu 5² = 25."],
  ["Jika 3x + 7 = 31, nilai x adalah", "8", ["6", "7", "9"], "3x = 24 sehingga x = 8."],
  ["Jika 5x − 9 = 26, nilai x adalah", "7", ["5", "6", "8"], "5x = 35 sehingga x = 7."],
  ["Jika 2(x + 4) = 22, nilai x adalah", "7", ["6", "8", "9"], "x + 4 = 11 sehingga x = 7."],
  ["P = 40% dari 70 dan Q = 1/2 dari 50. Hubungan P dan Q adalah", "P lebih besar dari Q", ["P lebih kecil dari Q", "P sama dengan Q", "tidak dapat ditentukan"], "P = 28 dan Q = 25, jadi P lebih besar."],
  ["P = 3/8 dari 80 dan Q = 45% dari 60. Hubungan P dan Q adalah", "P lebih besar dari Q", ["P lebih kecil dari Q", "P sama dengan Q", "tidak dapat ditentukan"], "P = 30 dan Q = 27, jadi P lebih besar."],
  ["P = 3/4 dari 64 dan Q = 2/3 dari 72. Hubungan P dan Q adalah", "P sama dengan Q", ["P lebih besar dari Q", "P lebih kecil dari Q", "tidak dapat ditentukan"], "Keduanya bernilai 48."],
  ["Semua analis teliti. Nia adalah analis. Kesimpulan yang sah adalah", "Nia teliti", ["Nia tidak teliti", "Semua orang analis", "Nia bukan pegawai"], "Nia termasuk kelompok analis, dan semua analis dinyatakan teliti."],
  ["Semua B adalah C. Sebagian A adalah B. Kesimpulannya", "Sebagian A adalah C", ["Semua A adalah C", "Tidak ada A yang C", "Semua C adalah A"], "Anggota A yang termasuk B juga termasuk C."],
  ["Jika sistem aktif maka lampu menyala. Lampu tidak menyala. Kesimpulan yang valid adalah", "sistem tidak aktif", ["sistem aktif", "lampu pasti rusak", "tidak ada hubungan"], "Modus tollens: jika aktif selalu menyala; tidak menyala berarti sistem tidak aktif."],
  ["Tidak ada dokumen rahasia yang boleh difoto. Berkas X boleh difoto. Kesimpulannya", "Berkas X bukan dokumen rahasia", ["Berkas X pasti rahasia", "semua dokumen boleh difoto", "Berkas X tidak memiliki isi"], "Berkas yang boleh difoto tidak termasuk kelompok yang dilarang difoto."],
  ["Lima buku berharga total Rp75.000 dengan harga sama. Harga satu buku adalah", "Rp15.000", ["Rp12.500", "Rp18.000", "Rp20.000"], "Rp75.000 ÷ 5 = Rp15.000."],
  ["Deret 3, 7, 11, 15, ... memiliki suku berikutnya", "19", ["17", "18", "21"], "Selisih antarbilangan adalah 4."],
  ["Deret 2, 5, 10, 17, ... memiliki suku berikutnya", "26", ["24", "25", "27"], "Selisihnya 3, 5, 7, 9; 17 + 9 = 26."],
  ["Hasil 1.000 dibagi 8 adalah", "125", ["115", "120", "150"], "1.000 ÷ 8 = 125."],
  ["15% dari 240 adalah", "36", ["24", "30", "40"], "10% = 24 dan 5% = 12; totalnya 36."],
  ["Harga naik dari Rp200.000 menjadi Rp260.000. Persentase kenaikannya", "30%", ["20%", "25%", "35%"], "Kenaikan Rp60.000 dibanding Rp200.000 adalah 30%."],
  ["Empat orang menyelesaikan tugas dalam 6 hari. Dengan laju sama, delapan orang memerlukan", "3 hari", ["2 hari", "4 hari", "8 hari"], "Total 4 × 6 = 24 orang-hari; 24 ÷ 8 = 3 hari."],
  ["Hasil dari 2/3 × 3/4 adalah", "1/2", ["1/4", "2/5", "3/8"], "Kalikan pembilang dan penyebut lalu sederhanakan: 6/12 = 1/2."],
  ["Tiga mesin menghasilkan 90 unit dalam 6 jam. Rata-rata hasil satu mesin per jam", "5 unit", ["3 unit", "4 unit", "6 unit"], "90 ÷ (3 × 6) = 5 unit per mesin per jam."],
  ["Pajak 5% dari harga Rp400.000 adalah", "Rp20.000", ["Rp15.000", "Rp18.000", "Rp25.000"], "5% × Rp400.000 = Rp20.000."],
  ["Sebuah rapat dimulai pukul 08.20 dan berlangsung 1 jam 35 menit. Rapat berakhir pukul", "09.55", ["09.45", "10.00", "10.05"], "08.20 ditambah 1 jam menjadi 09.20, lalu ditambah 35 menit menjadi 09.55."],
];

const TKP = [
  ["Warga lanjut usia kesulitan mengisi formulir digital.", "membantu mengisi sesuai keterangannya dan menjelaskan tahapnya", ["memintanya pulang", "mengisi tanpa konfirmasi", "menyuruh mencari bantuan sendiri", "mendahulukan pemohon lain tanpa penjelasan"], "Akses dibantu tanpa mengambil alih keputusan pemohon."],
  ["Antrean loket melambat karena printer kehabisan kertas.", "mengganti kertas, memberi informasi antrean, lalu melanjutkan layanan", ["menutup loket", "menyalahkan petugas logistik", "membiarkan warga menunggu tanpa kabar", "meminta warga mencetak sendiri"], "Masalah teknis ditangani sambil menjaga informasi dan kesinambungan layanan."],
  ["Rekan meminta Anda menitipkan absensi padahal ia belum datang.", "menolak dan menyampaikan bahwa absensi harus sesuai kehadiran", ["membantu sekali ini", "meminta imbalan", "diam saja", "mengisi lalu menghapus jejaknya"], "Kejujuran administrasi tidak boleh ditukar dengan solidaritas semu."],
  ["Pemohon marah karena berkasnya belum lengkap.", "mendengar keluhan lalu menjelaskan daftar kekurangan dan solusi yang tersedia", ["membalas dengan nada tinggi", "meminta pemohon membaca sendiri", "menghentikan layanan", "menyalahkan pemohon"], "Empati dan penjelasan konkret meredakan konflik sekaligus memberi jalan keluar."],
  ["Anda menemukan angka laporan berbeda dari sumber data.", "menahan pengiriman, menelusuri sumber, dan memberi tahu penanggung jawab", ["mengubah angka agar cocok", "mengirim dengan catatan pribadi", "menghapus data yang berbeda", "menunggu sampai ada yang menemukan"], "Akuntabilitas menuntut verifikasi sebelum laporan digunakan."],
  ["Dua unit saling menunggu saat permohonan warga harus segera diproses.", "menghubungi kedua unit, merangkum kebutuhan, dan menyepakati pemilik tindak lanjut", ["menyalahkan unit lain", "mengirim warga berulang kali", "mengerjakan tanpa kewenangan", "membiarkannya sampai besok"], "Koordinasi berbasis peran mempercepat layanan tanpa melampaui kewenangan."],
  ["Atasan meminta Anda menghapus catatan keluhan dari rekap.", "meminta dasar tertulis dan menjaga catatan sesuai prosedur pelaporan", ["langsung menghapus", "menyimpan salinan diam-diam tanpa melapor", "menyebarkan catatan ke grup", "menolak tanpa mencari penjelasan"], "Catatan keluhan harus dapat diaudit dan dikelola melalui prosedur."],
  ["Anda melihat tautan mencurigakan di komputer layanan.", "tidak membukanya, mengamankan perangkat, dan melapor ke kanal TI", ["mencoba membuka dengan cepat", "meneruskannya ke rekan", "menghapus tanpa laporan", "mengabaikannya"], "Keamanan informasi membutuhkan pencegahan dan pelaporan insiden."],
  ["Rekan baru salah memahami alur layanan.", "menjelaskan alur dengan contoh dan mengajaknya memeriksa SOP", ["membiarkan agar belajar sendiri", "menegurnya di depan warga", "mengambil semua tugasnya", "melaporkan tanpa memberi konteks"], "Umpan balik langsung dan rujukan SOP membangun kompetensi tanpa mempermalukan."],
  ["Warga meminta diproses lebih dahulu karena mengenal pejabat.", "menjelaskan antrean dan ketentuan yang berlaku secara sopan", ["memproses diam-diam", "menolak dengan kasar", "meminta bukti kedekatan", "menyuruhnya menghubungi pejabat"], "Layanan adil tidak boleh dipengaruhi kedekatan personal."],
  ["Target harian tinggi membuat tim tergoda melewati pemeriksaan berkas.", "mengusulkan pembagian tugas yang tetap mempertahankan pemeriksaan wajib", ["melewati semua pemeriksaan", "menunda semua pemohon", "menyalahkan target", "memeriksa secara acak"], "Produktivitas tidak boleh menghilangkan kontrol yang melindungi pemohon."],
  ["Pemohon tunanetra datang tanpa pendamping.", "menawarkan bantuan membaca dan memastikan setiap keputusan tetap dikonfirmasi", ["meminta ia membawa pendamping", "meminta pemohon lain membantu", "mengisi tanpa membacakan", "memintanya memakai layanan lain"], "Akomodasi akses harus membantu tanpa mengurangi otonomi pemohon."],
  ["Anda menerima instruksi lisan yang berbeda dari SOP.", "meminta klarifikasi dan mencatat arahan sebelum menjalankannya", ["memilih instruksi yang paling mudah", "mengabaikan keduanya", "menjalankan tanpa catatan", "menceritakan konflik ke publik"], "Klarifikasi dan pencatatan mencegah salah tafsir serta menjaga akuntabilitas."],
  ["Seorang warga mengirim data pribadi melalui grup umum.", "meminta warga menghapusnya dan mengarahkan ke kanal resmi yang aman", ["mengunduhnya untuk arsip pribadi", "meneruskan ke grup lain", "membiarkannya", "membalas dengan data pribadi petugas"], "Data pribadi harus dipindahkan ke kanal yang sesuai dan tidak diperluas penyebarannya."],
  ["Anda selesai menangani keluhan, tetapi penyebabnya belum tercatat.", "mencatat akar masalah, tindakan, dan tindak lanjut yang disepakati", ["menutup keluhan segera", "menunggu keluhan terulang", "menyalahkan sistem", "menghapus pesan awal"], "Pencatatan akar masalah mencegah penyelesaian semu dan memudahkan perbaikan."],
  ["Rekan memberi komentar merendahkan aksen pemohon.", "mengingatkan secara pribadi bahwa layanan harus menghormati semua warga", ["ikut tertawa", "menegur keras di depan pemohon", "mengabaikan", "meminta pemohon memaklumi"], "Koreksi yang tegas dan profesional menjaga martabat pemohon serta rekan."],
  ["Aplikasi layanan bermasalah saat jam ramai.", "mengaktifkan prosedur cadangan dan memberi estimasi yang jujur kepada warga", ["menyuruh warga mencoba terus", "menutup layanan tanpa informasi", "mengarang waktu pulih", "menyalahkan pengguna"], "Kontinuitas layanan memerlukan alternatif dan komunikasi yang jujur."],
  ["Anda menemukan kuitansi pengeluaran tanpa bukti pendukung.", "meminta bukti dilengkapi sebelum diproses dan mencatat kekurangannya", ["meloloskan karena rekan senior", "mengganti dengan perkiraan", "membuangnya", "menunggu pemeriksaan tahunan"], "Kontrol bukti menjaga pertanggungjawaban keuangan."],
  ["Tim berbeda pendapat tentang prioritas pekerjaan.", "membandingkan urgensi, dampak, dan tenggat sebelum menyepakati urutan", ["mengikuti suara terbanyak tanpa data", "memilih tugas sendiri", "menunda rapat", "meminta atasan memutus tanpa bahan"], "Prioritas yang dapat dijelaskan lebih kuat daripada preferensi pribadi."],
  ["Pemohon tidak memahami istilah dalam surat keputusan.", "menerjemahkan istilah ke bahasa sederhana tanpa mengubah makna", ["membacakan apa adanya", "menyuruh mencari di internet", "mengganti isi surat", "meminta menandatangani dulu"], "Komunikasi yang jelas membantu pemohon memahami hak dan kewajibannya."],
  ["Anda mendapat akses ke data yang tidak diperlukan untuk tugas.", "tidak menyalin data dan meminta pengaturan akses sesuai kebutuhan", ["menyimpannya untuk berjaga-jaga", "mengirim ke rekan", "membuka seluruh berkas", "mengambil tangkapan layar"], "Prinsip akses minimum melindungi data dan mengurangi risiko kebocoran."],
  ["Seorang pemohon memberi hadiah setelah layanan selesai.", "menolak dengan sopan dan melaporkannya sesuai ketentuan", ["menerima karena layanan sudah selesai", "menerima lalu membagi dengan tim", "menyimpan tanpa laporan", "meminta hadiah diganti uang"], "Hadiah terkait layanan tetap dapat memengaruhi integritas sehingga harus ditangani sesuai aturan."],
  ["Tugas kelompok hampir terlambat karena satu anggota kesulitan.", "membahas hambatan, membagi ulang bagian secara wajar, dan menetapkan tenggat", ["mengambil alih semua", "menyalahkan anggota", "mengeluarkannya dari tim", "menunggu tanpa rencana"], "Dukungan terukur menjaga hasil dan tanggung jawab bersama."],
  ["Anda salah memasukkan nomor surat.", "segera mengakui, memperbaiki melalui prosedur, dan memberi tahu pihak terdampak", ["menunggu jika ada yang sadar", "mengubah arsip tanpa jejak", "menyalahkan sistem", "menghapus surat"], "Kesalahan administratif harus dikoreksi secara terlacak dan terbuka kepada pihak terkait."],
  ["Warga meminta kepastian hasil sebelum verifikasi selesai.", "menjelaskan tahap yang sudah dan belum selesai tanpa menjanjikan hasil", ["menjanjikan agar warga tenang", "menolak memberi informasi", "menebak hasil", "meminta warga bertanya ke pejabat"], "Informasi proses yang jujur lebih aman daripada janji yang belum berdasar."],
  ["Rapat daring terganggu karena peserta berbicara bersamaan.", "menetapkan giliran bicara dan merangkum keputusan setiap agenda", ["mematikan semua mikrofon", "membiarkan rapat berjalan", "mengakhiri rapat", "memilih pendapat paling keras"], "Aturan partisipasi menjaga rapat tetap inklusif dan menghasilkan keputusan."],
  ["Anda harus melayani warga sambil menerima telepon internal penting.", "meminta izin, mengamankan antrean, lalu menangani telepon seefisien mungkin", ["meninggalkan loket", "mengabaikan warga", "mengangkat telepon sambil membocorkan data", "meminta warga menunggu tanpa estimasi"], "Keseimbangan layanan dan komunikasi internal perlu pengaturan yang terlihat oleh warga."],
  ["Dokumen digital memiliki dua versi dengan isi berbeda.", "memeriksa metadata dan sumber perubahan sebelum menetapkan versi yang berlaku", ["memilih file terbaru tanpa cek", "menggabungkan secara manual", "menghapus salah satunya", "mengirim keduanya tanpa keterangan"], "Versi yang sah harus ditentukan dari sumber dan riwayat perubahan, bukan nama file saja."],
  ["Pemohon mengeluhkan waktu tunggu yang melewati informasi awal.", "meminta maaf, memeriksa status, dan memberi estimasi baru yang realistis", ["mengatakan semua normal", "menyuruh menunggu saja", "menutup keluhan", "menyalahkan antrean"], "Respons yang baik menggabungkan empati, pemeriksaan status, dan informasi yang dapat dipercaya."],
  ["Anda melihat rekan meninggalkan meja layanan tanpa pengganti.", "memastikan antrean tetap terlayani dan mengingatkan rekan melalui jalur yang tepat", ["mengambil semua data di mejanya", "membiarkan antrean", "menegur di depan warga", "menutup loket"], "Layanan dijaga sementara masalah kedisiplinan disampaikan secara profesional."],
  ["Anggaran kegiatan berkurang di tengah pelaksanaan.", "meninjau prioritas, memangkas biaya non-esensial, dan melaporkan dampaknya", ["mengurangi kualitas secara diam-diam", "meminta tambahan tanpa analisis", "membatalkan seluruh kegiatan", "menggunakan dana lain tanpa persetujuan"], "Penyesuaian anggaran harus berbasis prioritas dan dapat dipertanggungjawabkan."],
  ["Anda menerima kritik atas cara menjelaskan layanan.", "meminta contoh bagian yang membingungkan dan memperbaiki penjelasan", ["membela diri", "mengabaikan kritik", "menyalahkan latar belakang pemohon", "mengganti prosedur tanpa cek"], "Kritik menjadi masukan bila diterjemahkan menjadi perbaikan komunikasi yang terukur."],
  ["Pemohon meminta data milik orang lain tanpa dasar kewenangan.", "menjelaskan batas akses dan menawarkan informasi publik yang memang tersedia", ["memberikan karena ia mendesak", "mengirim sebagian data", "meminta imbalan", "menyuruh mencari sendiri"], "Perlindungan data harus berjalan bersama pemberian informasi yang memang terbuka."],
  ["Tim berhasil menyelesaikan pekerjaan lebih cepat.", "memeriksa kualitas hasil dan mendokumentasikan cara kerja yang efektif", ["langsung menutup pekerjaan", "menghapus catatan proses", "menambah target tanpa evaluasi", "menganggap semua langkah tidak perlu"], "Kecepatan bernilai bila hasilnya tetap benar dan praktik baik dapat dipelajari."],
  ["Anda melihat indikator kinerja akan tercapai, tetapi satu layanan warga tertunda.", "menyelesaikan kebutuhan warga dan mencatat dampaknya pada indikator", ["menutup kasus tertunda", "mengubah status agar target tercapai", "memindahkan tanggung jawab", "mengabaikan karena jumlahnya kecil"], "Kinerja publik tidak boleh dicapai dengan menyembunyikan kasus yang belum selesai."],
  ["Atasan tidak hadir saat keputusan rutin harus dibuat.", "memeriksa kewenangan, mengambil keputusan dalam batasnya, dan mencatat alasan", ["menunggu tanpa batas", "memutus di luar kewenangan", "meminta warga memilih", "mengikuti kebiasaan tanpa cek"], "Keputusan yang baik berada dalam batas kewenangan dan memiliki jejak alasan."],
  ["Seorang pemohon mengalami hambatan bahasa.", "mencari bantuan penerjemahan yang tersedia dan memastikan ulang pemahamannya", ["meninggikan suara", "menghentikan layanan", "meminta tanda tangan tanpa penjelasan", "menebak kebutuhannya"], "Bantuan komunikasi mencegah kesalahan dan menjaga akses yang setara."],
  ["Anda diminta membagikan kata sandi akun kerja kepada rekan.", "menolak berbagi dan mengarahkan rekan ke prosedur akses resmi", ["memberikannya untuk sementara", "menulis di kertas meja", "mengganti kata sandi bersama", "mengirim melalui chat pribadi"], "Kredensial bersifat pribadi dan harus dikelola melalui mekanisme akses resmi."],
  ["Hasil survei kepuasan turun, tetapi penyebabnya belum diketahui.", "mengelompokkan keluhan, memeriksa proses, dan menguji perbaikan kecil", ["menyalahkan responden", "menghapus survei", "mengubah target", "menebak satu penyebab"], "Perbaikan berbasis data dimulai dari pola keluhan dan pengujian tindakan."],
  ["Warga datang menjelang loket tutup dengan kebutuhan mendesak.", "memeriksa apakah dapat diselesaikan hari itu dan menjelaskan alternatif bila tidak", ["langsung menolak", "memproses tanpa cek", "menyuruh datang kapan saja", "menutup loket lebih cepat"], "Keadilan layanan membutuhkan pemeriksaan kebutuhan dan alternatif yang jelas."],
  ["Anda melihat dokumen tercetak tertinggal di printer bersama.", "mengamankannya dan mengembalikan kepada pemilik melalui kanal yang tepat", ["membaca isinya", "memotret dokumen", "membiarkannya", "membuangnya"], "Dokumen tertinggal berpotensi memuat informasi sensitif dan harus diamankan."],
  ["Rekan mengusulkan memakai angka lama agar laporan cepat selesai.", "menolak penggunaan angka tanpa verifikasi dan mengusulkan batas waktu yang realistis", ["menyetujui jika selisih kecil", "menyalin tanpa catatan", "menghapus data baru", "menunda tanpa memberi alasan"], "Ketepatan data lebih penting daripada kecepatan semu; tenggat perlu dinegosiasikan secara terbuka."],
  ["Anda diminta membantu pekerjaan unit lain pada jam layanan.", "memeriksa prioritas dan memastikan loket utama tetap memiliki petugas", ["langsung meninggalkan loket", "menolak semua bantuan", "meminta warga menunggu", "mengambil pekerjaan tanpa pembagian"], "Bantuan lintas unit harus mempertimbangkan dampak pada layanan utama."],
  ["Setelah kegiatan, terdapat sisa uang dan bukti belanja belum lengkap.", "menghentikan pembagian sisa, melengkapi bukti, dan melaporkan rekonsiliasi", ["membagikan rata-rata", "menyimpan sementara", "menganggap sisa sebagai bonus", "menghapus kuitansi yang hilang"], "Rekonsiliasi dan bukti lengkap menjaga dana publik tetap akuntabel."],
  ["Seorang warga mengunggah keluhan dengan bahasa keras di media sosial.", "menjawab singkat dengan empati dan mengarahkan ke kanal penanganan yang dapat dilacak", ["membalas secara defensif", "menghapus komentar", "membuka data pemohon", "mengajak berdebat"], "Respons publik harus menjaga martabat, privasi, dan jalur penyelesaian yang jelas."],
];

function objectiveQuestion(category, index, item) {
  const [question, correct, others, explanation] = item;
  const shift = index % 4;
  const ordered = [correct, ...others].map((_, i, values) => values[(i + shift) % values.length]);
  const correctIndex = ordered.indexOf(correct);
  const id = `TRY-L1-S02-${category}-${String(index + 1).padStart(2, "0")}`;
  return {
    schemaVersion: "1.0", id, sourceQuestionId: `editorial-l1-s02-${category}-${String(index + 1).padStart(2, "0")}`,
    version: 1, category, subcategory: category === "TWK" ? "Wawasan kebangsaan" : "Kemampuan numerik dan logika",
    competencyId: category === "TWK" ? "twk-nilai-kebangsaan" : "tiu-penalaran-dasar", difficulty: 1,
    question, options: ordered.map((text, optionIndex) => ({ id: LETTERS[optionIndex], text })),
    correctOptionId: LETTERS[correctIndex], explanation: `Kunci ${LETTERS[correctIndex]} — ${explanation}`,
    solutionSteps: [explanation], estimatedTimeSeconds: category === "TWK" ? 60 : 75,
    sourceType: "original-practice", sourceReference: "editorial-bank/l1-s02", media: [], status: "VALIDATED",
  };
}

/** Bobot 1–4 tiap pengecoh, urut seperti daftar pengecoh di TKP. */
const TKP_WEIGHTS = (
  "1432 1234 3142 1423 2413 2143 2314 2143 3142 1423 1324 3412 3241 3142 4321 1432 4321 3214 3124 4312 4132 3421 4213 4321 2314 4321 3214 3214 3412 2341 2431 3214 2314 4132 2143 4123 3124 4132 2134 3421 3142 3214 1243 3421 4312"
).split(" ");

function tkpQuestion(index, item) {
  const [question, best, others, explanation] = item;
  const shift = index % 5;
  const ordered = [best, ...others].map((_, i, values) => values[(i + shift) % values.length]);
  const bestIndex = ordered.indexOf(best);
  const options = ordered.map((text, optionIndex) => ({ id: TKP_LETTERS[optionIndex], text }));
  // Bobot mengikuti ISI opsi (terbaik = 5), bukan posisi huruf setelah diacak.
  const scoreByText = new Map([[best, 5], ...others.map((text, i) => [text, Number(TKP_WEIGHTS[index][i])])]);
  const optionScores = Object.fromEntries(options.map((option) => [option.id, scoreByText.get(option.text)]));
  const id = `TRY-L1-S02-TKP-${String(index + 1).padStart(2, "0")}`;
  return {
    schemaVersion: "1.0", id, sourceQuestionId: `editorial-l1-s02-TKP-${String(index + 1).padStart(2, "0")}`,
    version: 1, category: "TKP", subcategory: "Pelayanan publik dan integritas", competencyId: "tkp-pelayanan-integritas",
    difficulty: 1, question: `${question} Apa tindakan Anda?`, options, optionScores,
    explanation: `Opsi ${TKP_LETTERS[bestIndex]} paling kuat karena ${explanation}`,
    solutionSteps: [explanation], estimatedTimeSeconds: 75,
    sourceType: "original-practice", sourceReference: "editorial-bank/l1-s02", media: [], status: "VALIDATED",
  };
}

export function authorLevel1Set02() {
  if (TWK.length !== 30 || TIU.length !== 35 || TKP.length !== 45) {
    throw new Error(`Bank tidak sesuai blueprint: TWK ${TWK.length}, TIU ${TIU.length}, TKP ${TKP.length}`);
  }
  const questions = [
    ...TWK.map((item, index) => objectiveQuestion("TWK", index, item)),
    ...TIU.map((item, index) => objectiveQuestion("TIU", index, item)),
    ...TKP.map((item, index) => tkpQuestion(index, item)),
  ];
  const set = {
    schemaVersion: "1.0", setId: "tryout-skd-l1-s02", title: "Tryout SKD Level 1 Set 02",
    examType: "tryout-skd", level: 1, status: "VALIDATED", version: 1,
    sourceIds: ["editorial-bank-l1-s02"], blueprint: { TWK: 30, TIU: 35, TKP: 45 },
    questionCount: questions.length, questions,
  };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(set, null, 1), "utf8");
  return set;
}

export function main() {
  const set = authorLevel1Set02();
  console.log(`author-tryout-level1-s02: ${set.questionCount} soal ditulis sebagai VALIDATED editorial snapshot`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
