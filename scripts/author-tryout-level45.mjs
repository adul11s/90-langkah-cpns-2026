/**
 * Menulis set tryout DRAFT level 4 dan 5 (pekerjaan editorial).
 *
 * Status DRAFT = menunggu review semantik manusia sebelum bisa dinaikkan
 * menjadi VALIDATED (aturan spec: soal baru level 4–5 wajib review semantik).
 * UI katalog hanya menampilkan set VALIDATED.
 *
 * Komposisi:
 * - TWK: bank konseptual level 4 (analisis kasus) dan level 5 (kasus kompleks).
 * - TIU: bank numerik parametrik dengan jawaban dihitung programatik
 *   (persentase berantai, deret, rasio, aritmetika sosial), tingkat
 *   kekompleksan naik per level.
 * - TKP: bank skenario layanan/integritas/dedikasi/kerja sama/inklusi dengan
 *   opsi berbobot menurun 5..1.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const BLUEPRINT = { TWK: 30, TIU: 35, TKP: 45 };

// ===== Bank TWK =====
const TWK_L4 = [
  ["Nilai Pancasila yang paling relevan ketika kepala desa menahan diri untuk tidak memanfaatkan aset desa demi kepentingan keluarganya adalah", "Keadilan sosial", "Ketuhanan", "Persatuan", "Kemanusiaan", "Musyawarah"],
  ["Pembukaan UUD 1945 alinea keempat menegaskan bahwa kemerdekaan dirumuskan", "dalam suatu Undang-Undang Dasar", "oleh bangsa asing", "oleh Majelis Permusyawaratan saja", "atas dasar kekuatan militer", "sebagai hadiah kolonial"],
  ["Bila dua adat berbeda menuntut ritus berbeda di satu desa, sikap yang paling sesuai dengan Bhinneka Tunggal Ika adalah", "mengakomodasi ritus berdampingan dengan kesepakatan warga", "melarang ritus minoritas", "menyalahkan pendatang", "memindahkan warga minoritas", "membiarkan konflik memanas"],
  ["Pancasila sebagai ideologi terbuka berarti", "nilai dasarnya tetap, penerapannya berkembang sesuai zaman", "semua nilainya boleh diganti", "tidak perlu dijabarkan", "hanya berlaku untuk pemerintah", "mengikuti ideologi asing"],
  ["Sumpah pemuda 1928 mempersatukan pemuda karena", "kesadaran satu nusa, satu bangsa, satu bahasa", "perintah penjajah", "keuntungan ekonomi", "persaingan antar daerah", "keinginan memisahkan diri"],
  ["Ketika hukum membebani warga miskin namun melindungi pemilik modal besar, prinsip yang dilanggar adalah", "keadilan sosial bagi seluruh rakyat Indonesia", "ketuhanan semata", "persatuan wilayah", "kesatuan bahasa", "bhinneka tunggal ika"],
  ["Pengamalan sila ketiga dalam kehidupan kampus paling tepat melalui", "kerja sama organisasi lintas etnis", "toleransi ibadah", "sholat bersama", "voting ketua", "beasiswa"],
  ["Menjaga wilayah perbatasan dan membantu warga sesuai hukum merupakan ungkapan", "jiwa bela negara yang tulus", "nasionalisme sempit", "chauvinisme", "primordialisme", "etnosentrisme"],
  ["UUD NRI 1945 menegaskan kedaulatan berada di tangan rakyat pada pasal", "1 ayat (2)", "1 ayat (1)", "27 ayat (2)", "28J", "33 ayat (1)"],
  ["Kasus: warga menolak rencana pabrik karena khawatir lingkungan. Langkah pertama yang sesuai demokrasi Pancasila adalah", "musyawarah mempertemukan data dampak dan kebutuhan warga", "menunjuk warga penolak", "memaksakan perizinan", "mengabaikan protes", "mengadili pabrik tanpa bukti"],
  ["Sikap yang mencerminkan gotong royong dalam penanggulangan bencana adalah", "warga dan pemerintah berbagi peran sesuai kemampuan", "menunggu bantuan asing", "hanya aparat bekerja", "memunguti bantuan", "menutup akses relawan"],
  ["Kewarganegaraan ganda tidak diakui UUD karena prinsip", "kesatuan hukum dan loyalitas negara", "kesetaraan gender", "ekonomi kerakyatan", "pendidikan nasional", "hak asasi"],
  ["Amandemen UUD menjaga hak warga tetapi tetap membatasi hak yang bertentangan dengan", "nilai moral dan ketertiban umum", "kepentingan pemilik modal", "selera penguasa", "adat setempat semata", "kebebasan mutlak individu"],
  ["Fungsi Pancasila sebagai paradigma pembangunan berarti", "nilai sila menjadi kerangka kebijakan pembangunan", "simbol upacara", "lagu kebangsaan", "struktur kabinet", "sanksi pidana"],
  ["Warga merasa kebijakan diskriminatif terhadap etnisnya. Saluran konstitusional paling tepat adalah", "uji materi melalui pengadilan dan partisipasi publik", "membalas dengan kekerasan", "mengisolasi wilayahnya", "menyebarkan hasutan", "menghentikan pajak"],
  ["Persatuan Indonesia diuji ketika", "isu SARA digunakan untuk menangani warga", "ada kenaikan harga", "ada gelombang libur", "ada pemilihan ketua RT", "ada perubahan jam kerja"],
  ["Sila kedua menuntut sikap", "menolong korban bencana tanpa memandang suku", "menutup nasib sesama", "mengabaikan beda keyakinan", "memihak kerabat", "menjual bantuan"],
  ["Bhinneka Tunggal Ika artinya", "berbeda-beda tetapi tetap satu jua", "sama sekali tidak berbeda", "bersatu dengan paksa", "satu hanya untuk mayoritas", "berbeda untuk berpisah"],
  ["Keteladanan pemimpin yang mendukung ketuhanan dan moral adalah", "melaksanakan kebijakan tanpa gratifikasi", "membangun gedung ibadah pribadi", "berpura-pura saleh di depan publik", "memaksa pegawai beribadah", "menyalurkan dana ke kerabat"],
  ["Semangat bela negara bukan hanya militer tetapi juga", "menegakkan hukum dan mengabdi kepada warga", "membenci negara lain", "menghindari SOP", "menolak bekerja", "menyebarkan berita bohong"],
  ["Jika Undang-Undang baru diduga bertentangan dengan Pancasila dan UUD NRI 1945, langkah konstitusionalnya adalah", "mengajukan uji materi ke Mahkamah Konstitusi", "tetap melaksanakannya tanpa kajian", "menggantinya dengan adat", "menunggu adanya protes", "mengubahnya sendiri di tingkat eksekutif"],
  ["Toleransi beribadah yang sehat adalah", "menghormati ibadah agama lain tanpa mencampurnya", "ikut beribadah agama lain", "melarang ibadah dekat rumah", "mengubah ritual agama", "menyamakan semua agama"],
  ["Keputusan penuh musyawarah yang mengabaikan minoritas rentan melanggar", "keadilan dan kemanusiaan", "kedaulatan wilayah", "kesatuan bahasa", "belajar wajib", "pajak daerah"],
  ["Contoh pengamalan sila kelima dalam lingkungan kantor adalah", "promosi berdasar kinerja dan kebutuhan layanan", "promosi senioritas mutlak", "promosi terdekat", "promosi oleh ucapan", "promosi melalui dana"],
  ["Kewajiban warga negara menurut UUD antara lain", "menaati hukum dan ikut serta dalam pertahanan serta keamanan negara", "memilih partai tertentu", "membayar kewajiban yang melampaui asetnya", "bekerja di instansi pemerintah", "menjadi anggota organisasi tertentu"],
  ["Nasionalisme yang sehat ditunjukkan oleh", "bangga memakai produk lokal dengan tetap terbuka pada standar dunia", "menolak semua produk asing", "membenci wisatawan", "menyembunyikan kerja sama", "menutup diri dari perjanjian"],
  ["Kasus: fatwa keagamaan berbenturan dengan aturan negara. Pancasila memandu melalui", "musyawarah menempatkan keduanya pada nilai keadilan dan ketuhanan", "memihak fatwa sepenuhnya", "memihak aturan tanpa dialog", "melarang diskusi", "membiarkan konflik"],
  ["Kemandirian nasional dalam pembangunan tercermin ketika", "ketergantungan pangan dikurangi dengan program yang berkelanjutan", "meminjam semakin besar", "melepas lahan untuk asing", "mengimpor semuanya", "menghentikan inovasi"],
  ["Hakikat toleransi dalam sila pertama adalah", "kebebasan beragama dengan penghormatan antarpemeluk", "sama-rata semua agama", "negara berbasis agama tunggal", "agama urusan pribadi tanpa batas sosial", "ibadah bersama di tempat ibadah"],
  ["Undang-Undang melindungi hak cipta karya warga karena", "keadilan menghargai karya dan kerja", "ketuhanan murni", "persatuan wilayah", "belajar mandiri", "bhinneka tunggal ika"],
];

const TWK_L5 = [
  ["Ketika amandemen mengubah struktur lembaga negara tetapi tidak menyentuh Pembukaan, hal ini menegaskan", "Pembukaan sebagai kaidah fundamental yang tak tersentuh", "Pembukaan bisa diubah setiap zaman", "amandemen tidak sah", "lembaga negara tak terikat konstitusi", "hak warga berkurang"],
  ["Kasus kompleks: proyek strategis melibatkan tanah adat, kebutuhan energi, dan risiko ekologi. Kerangka Pancasila yang benar adalah", "memadukan keadilan sosial, ketahanan nasional, dan kearifan lokal melalui proses partisipatif", "memilih investor", "mengadili proyek", "mengikuti keinginan adat sepenuhnya", "mengesampingkan ekologi"],
  ["Ketika kepentingan regional menuntut otonomi luas, pemersatunya adalah", "otonomi dalam kerangka NKRI dengan pembagian wewenang yang adil", "federalisme paksa", "sentralisasi total", "pemisahan wilayah", "penundaan otonomi"],
  ["Manajemen risiko konflik SARA yang sesuai Bhinneka adalah", "deteksi dini, dialog lintas kelompok, dan penegakan hukum setara", "menyalurkan konflik", "menutup forum diskusi", "memihak mayoritas", "mengangkat isu politiknya"],
  ["Kebebasan pers di hadapan kasus ujaran kebencian etnis dibatasi oleh", "hak martabat kelompok dan ketertiban umum", "kepentingan pengiklan", "selera redaksi", "permintaan tokoh", "tekanan modal"],
  ["Kasus: warga miskin menolak relokasi karena mata pencaharian terancam. Keadilan sosial menuntut", "skema relokasi dengan proteksi penghidupan dan partisipasi warga", "relokasi paksa", "pengabaian perizinan", "kompensasi simbolis", "penundaan tanpa solusi"],
  ["Bila tata kelola korupsi menyeret lembaga negara, pemulihan kepercayaan warga paling berlandaskan", "penegakan hukum setara dan transparansi anggaran", "pidato moral", "perombakan personel saja", "penambahan birokrasi", "pembentukan komite baru"],
  ["Ideologi Pancasila dalam era digital diuji oleh", "disinformasi yang memecah belah bangsa", "penggunaan media sosial semata", "perkembangan teknologi", "globalisasi ekonomi", "perubahan mode berpakaian"],
  ["Ketika norma agama dan hukum negara sama-sama mengatur keluarga, hubungan yang benar adalah", "negara memayungi ranah sipil sementara nilai agama menghidupi moral warga", "negara menggantikan agama", "agama menggantikan hukum", "keduanya saling meniadakan", "hukum menyerah pada opini"],
  ["Kasus: aparat menghadapi massa yang membakar kantor. Tindakan sesuai bela negara dan kemanusiaan adalah", "mengamankan warga dan aset dengan tindakan proporsional", "membalas massa", "meninggalkan pos", "menembak tanpa peringatan", "menutup mata"],
  ["Ketika putusan pengadilan diabaikan pejabat, yang terancam adalah", "kedaulatan hukum dan keadilan sosial", "persatuan bahasa", "bhinneka tunggal ika", "ketuhanan semata", "belajar nasional"],
  ["Kasus: bantuan COVID dialihkan ke kerabat pejabat. Nilai Pancasila yang paling jelas dilanggar adalah", "keadilan sosial bagi seluruh rakyat Indonesia", "persatuan wilayah", "belajar nasional", "bahasa persatuan", "musyawarah"],
  ["Ketika pendatang menguasai pasar tradisional dan warga lokal marah, kebijakan yang sesuai Bhinneka adalah", "fasilitasi keduanya dengan aturan pasar yang adil", "mengusir pendatang", "membiarkan pasar menutup", "memindahkan pendatang", "memberi monopoli lokal"],
  ["Amandemen hak asasi tidak menghapus kewajiban warga. Hubungan keduanya adalah", "hak dan kewajiban berimbang dalam ketertiban sosial", "hak menang mutlak", "kewajiban menang mutlak", "kewajiban hanya bagi pejabat", "hak hanya bagi warga kaya"],
  ["Kasus: warga perbatasan menonton media negara tetangga. Penguatan kesadaran warga paling tepat melalui", "pendidikan kewarganegaraan dan layanan informasi publik yang tepat", "memblokir sinyal", "melarang menonton", "menuduh warga berkhianat", "menutup perbatasan"],
  ["Ketika tuntutan keadilan gender bertentangan dengan adat lokal tertentu, Pancasila mengarahkan", "dialog yang menempatkan martabat manusia dan keadilan sebagai rujukan", "menyerahkan pada adat sepenuhnya", "menghapus adat", "menyerahkan pada agama semata", "membiarkan konflik"],
  ["Kasus: bencana melanda dua etnis yang sedang berebut lahan. Upaya yang paling tepat adalah", "penanganan bencana bersama dengan musyawarah lahan pasca-bencana", "menyalurkan bantuan per etnis", "menunggu bencana mereda", "memisahkan pengungsian", "mengadili salah satu"],
  ["Penerapan nilai sila keempat dalam pembuatan kebijakan nasional berarti", "pemetaan stakeholder, pendengaran publik, dan keputusan bersama", "voting mayoritas paksa", "keputusan eksekutif sendiri", "jajak pendapat daring", "dekrit"],
  ["Kasus: generasi muda melirik ideologi alternatif. Jawaban Pancasila paling tepat adalah", "internalisasi nilai melalui teladan dan partisipasi nyata", "larangan membahas ideologi", "hukuman bagi penikmat ideologi", "penutupan forum kampus", "propaganda satu arah"],
  ["Ketika berbagi air antara dua desa memicu konflik, keadilan sosial menuntut", "pembagian berbasis kebutuhan dengan musyawarah dan data", "pembagian wilayah paksa", "menjual air mahal", "menunggu musim", "menuduh desa lain"],
  ["Ketika negara menghadapi infiltrasi ideologi asing lewat internet, pertahanan ideologi yang tepat adalah", "penguatan literasi digital dan keteladanan nilai", "penutupan akses", "hukuman penonton", "propaganda balik", "penambahan sensor berita umum"],
  ["Ketika pembangunan terkonsentrasi di ibu kota, sila kelima menuntut", "pemerataan pembangunan antarwilayah", "pemindahan seluruh warga", "pembangunan gedung ikon", "penambahan tarif tol", "penghentian proyek"],
  ["Kasus: pejabat memilih investasi yang merugikan warga tetapi menguntungkan kerabat. Sila yang paling langsung dilanggar adalah", "keadilan sosial bagi seluruh rakyat Indonesia", "persatuan wilayah", "belajar nasional", "bahasa persatuan", "musyawarah"],
  ["Ketika warga menuntut pemilu yang jujur, nilai yang menopangnya adalah", "kedaulatan rakyat dan keadilan", "persatuan bahasa", "belajar nasional", "bhinneka tunggal ika", "musyawarah"],
  ["Kasus: sekolah membedakan pelayanan berdasarkan agama. Kebijakan yang benar adalah", "pelayanan setara dengan penghormatan kebutuhan ibadah masing-masing", "pelayanan khusus satu agama", "larangan beribadah", "penggabungan ibadah", "penambahan tarif"],
  ["Ketika negara menghadapi bencana nasional, semangat bela negara non-militer paling nyata melalui", "koordinasi relawan, transparansi bantuan, dan ketertiban warga", "menutup wilayah", "menumpuk bantuan", "menyalahkan korban", "menunggu tentara"],
  ["Ketika sumber daya alat kelengkapan negara memihak eksekutif, pemulihan kelembagaan yang tepat adalah", "memperkuat fungsi pengawasan dan transparansi", "mengganti nama lembaga", "menambah jabatan", "menutup lembaga", "membalikkan komposisi"],
  ["Kasus: adat menolak sekolah perempuan. Negara sebaiknya", "memastikan hak pendidikan melalui dialog, pendampingan, dan penegakan aturan", "menutup adat", "mengabaikan warga", "memberi izin khusus untuk meniadakan sekolah", "menuduh adat kuno"],
  ["Ketika dua negara tetangga menuntut wilayah yang sama, bela negara sesuai hukum internasional adalah", "negosiasi dan forum hukum sambil mempertahankan kedaulatan", "menyerang dulu", "menyerahkan wilayah", "menutup perbatasan", "memblokir dagang"],
  ["Ketika kebijakan ekonomi menaikkan ketimpangan, Pancasila menuntut", "penyesuaian kebijakan dengan distribusi yang lebih adil", "penambahan subsidi konsumsi", "penambahan pajak rendah", "penundaan data", "penurunan gaji minimum"],
];

// ===== Bank TKP (skenario + 5 opsi terurut bobot 5..1) =====
const TKP_L4 = [
  ["Nasabah marah karena datanya tercecer antar-antrean. Anda petugas yang baru masuk.", "Meminta maaf, memastikan ulang data, dan memproses dengan catatan antrean.", "Menyalahkan sistem antrean lama.", "Menyarankan nasabah datang lain hari.", "Meneruskan keluhan ke atasan.", "Meminta nasabah tenang tanpa tindakan."],
  ["Atasan menugaskan pekerjaan di luar keahlian Anda saat beban tim penuh.", "Menyatakan batas kemampuan sambil menawarkan cara menyelesaikan.", "Menolak tugas langsung.", "Mengerjakan sembarangan.", "Membiarkan tugas mangkrak.", "Meminta rekan mengerjakan."],
  ["Warga menolak surat karena tidak paham isi. Anda petugas layanan.", "Menjelaskan isi dengan bahasa sederhana dan contoh konkret.", "Menunjuk pasal kepadanya.", "Meminta warga membawa penerjemah.", "Meneruskan ke petugas lain.", "Menunggu warga bertanya lagi."],
  ["Rekan tim memanfaatkan jam kerja untuk bisnis pribadi.", "Mengingatkan secara pribadi dan menawarkan bantuan mengatur waktu.", "Melaporkan ke atasan langsung.", "Membisikkan ke rekan lain.", "Membiarkan sebagai urusan pribadi.", "Mengikuti contohnya."],
  ["Anda menemukan kebijakan baru bertentangan dengan SOP yang menguntungkan warga.", "Memetakan perbedaan dan mengajukan usulan penyelarasan.", "Mengabaikan SOP lama.", "Melaksanakan kebijakan tanpa membaca.", "Menunggu instruksi.", "Menyebarkan kritik ke grup."],
  ["Klien mendesak pekerjaan selesai hari ini; rekan lain menolak membantu.", "Membuat urutan prioritas dan membagi tugas yang realistis.", "Mengeluh di grup tim.", "Menyerah pada tenggat.", "Mengerjakan sendiri tanpa koordinasi.", "Menunda pekerjaan lain."],
  ["Warga difabel menemui loket yang tinggi tanpa akses ramah.", "Menurunkan diri, melayani di tempat yang mudah diakses, dan mencatat usulan fasilitas.", "Meminta dibawa ke lantai atas.", "Melayani di pintu.", "Menunggu fasilitas dibangun.", "Meminta keluarganya yang datang."],
  ["Atasan meminta data yang Anda tidak punya tapi rekan tim punya.", "Menghubungi rekan, menjelaskan kebutuhan, dan merangkum hasilnya.", "Melapor data tidak ada.", "Menunggu rekan membalas email.", "Menebak data.", "Menunda laporan."],
  ["Anda disalahkan atas kesalahan sistem yang bukan perbuatan Anda.", "Menjelaskan fakta dengan data secara tenang dan menawarkan solusi.", "Membalas tuduhan dengan nada keras.", "Menerima tuduhan diam-diam.", "Menyalahkan rekan.", "Menunggu tuduhan reda."],
  ["Warga tua tidak bisa mengisi formulir digital.", "Menemani mengisi langkah demi langkah dengan sabar.", "Menunjuk petunjuk tertulis.", "Meminta cucunya membantu.", "Menolak dengan alasan digital.", "Mengisi sendiri tanpa konfirmasi."],
  ["Rapat tim memutuskan kebijakan yang Anda yakini merugikan warga.", "Menyampaikan keberatan dengan data saat rapat, menerima hasil jika disepakati.", "Membicarakan di luar rapat.", "Mengikuti tanpa suara.", "Menghambat pelaksanaan.", "Menolak rapat berikutnya."],
  ["Jam layanan sudah tutup tetapi ada warga datang dari jauh dengan dokumen lengkap.", "Melayani dengan tetap mencatat sebagai layanan lewat jam sesuai ketentuan.", "Menolak tegas.", "Melayani tanpa mencatat.", "Meminta warga menginap.", "Meneruskan ke esok tanpa penjelasan."],
  ["Atasan meminta Anda menandatangani laporan yang tidak Anda kerjakan.", "Meminta klarifikasi peran dan memastikan substansi sebelum menandatangani.", "Menandatangani cepat.", "Menolak tanpa menjelaskan.", "Meneruskan ke rekan.", "Mengubah isi laporan."],
  ["Rekan berprestasi dianugerahi atas kerja tim Anda.", "Mengucapkan selamat dan mencatat kontribusi tim untuk evaluasi berikutnya.", "Membalas dengan kritik.", "Membiarkan tanpa catatan.", "Menuduh plagiari.", "Menurunkan kerja tim."],
  ["Anda melihat antrean panjang karena satu loket tutup tanpa pemberitahuan.", "Membuka loket tambahan atau mengumumkan ulasan antrean.", "Membiarkan antrean berjalan pelan.", "Menunggu atasan.", "Menyalahkan loket tutup.", "Meninggalkan lokasi."],
  ["Warga memaksa keputusan dengan menaikkan suara dan mengancam menyebarkan video.", "Tetap tenang, menjelaskan prosedur, dan menawarkan saluran resmi pengaduan.", "Menaikkan suara balik.", "Menghentikan layanan.", "Menyalin ancaman.", "Meminta aparat menangkap."],
  ["Anda menerima tugas dari dua atasan yang bertentangan.", "Menyampaikan benturan kepada keduanya dan meminta penegasan prioritas.", "Mengerjakan dua-duanya setengah.", "Memilih atasan lebih senior diam-diam.", "Menunda keduanya.", "Mengeluh ke rekan."],
  ["Pekerjaan rutin terasa monoton dan kinerja tim melandai.", "Mengusulkan pemetaan tugas dan variasi peran untuk motivasi.", "Menunggu perintah.", "Mengeluh bersama.", "Mengabaikan kualitas.", "Meminta pindah unit."],
  ["Warga difabel pendengaran sulit berkomunikasi di loket.", "Menyediakan tulisan atau penerjemah isyarat yang tersedia.", "Berbicara lebih keras.", "Menuliskan cepat lalu pergi.", "Meminta orang lain berbicara.", "Menunggu penerjemah tanpa alternatif."],
  ["Atasan meminta pendapat jujur tentang kebijakannya.", "Menyampaikan analisis jujur dengan data dan usulan perbaikan.", "Menyepakati semua.", "Membisikkan ke rekan.", "Diam agar aman.", "Mengkritik di media."],
  ["Warga menolak membayar retribusi karena merasa layanan buruk.", "Menjelaskan dasar retribusi, mencatat keluhan layanan, dan menindaklanjuti perbaikan.", "Menerapkan denda.", "Membebas tanpa prosedur.", "Mengabaikan keluhan.", "Menutup loket."],
  ["Anda diberi tenggat tidak masuk akal untuk laporan berdampak luas.", "Menegosiasikan lingkup realistis dan mengirim draft bertahap.", "Menerima lalu mengirim kualitas rendah.", "Menolak mentah.", "Menunda tanpa berita.", "Membuat laporan tebak-tebakan."],
  ["Saat libur nasional, muncul kebutuhan darurat di kantor.", "Menawarkan kesiapsiagaan sesuai jadwal piket yang disepakati.", "Mengabaikan panggilan.", "Datang tanpa koordinasi.", "Meminta penggantian libur tanpa syarat.", "Menghindar dari grup."],
  ["Warga menawarkan hadiah setelah layanan selesai.", "Menolak dengan sopan dan menjelaskan standar integritas.", "Menerima kecil-kecilan.", "Menerima dan melapor.", "Meminta lebih.", "Menerima diam-diam."],
  ["Tim kehilangan arah karena perubahan atasan baru dengan gaya berbeda.", "Mengusulkan sesi penyelarasan tugas dan ekspektasi bersama.", "Menunggu gaya baru jelas sendiri.", "Mengikuti gaya lama.", "Membalikkan aturan.", "Mengeluh ke unit lain."],
  ["Warga menuntut data yang tidak boleh dibuka.", "Menjelaskan dasar kerahasiaan dan menawarkan data yang bisa dibuka.", "Membuka sebagian.", "Membuka semua.", "Menolak tanpa penjelasan.", "Meneruskan permintaan diam-diam."],
  ["Rekan yang berbeda unit menolak berbagi data yang dibutuhkan layanan warga.", "Menjembatani komunikasi dan mengusulkan kesepakatan pertukaran data.", "Memelintir aturan.", "Membajak data.", "Menunggu surat resmi tanpa tindakan.", "Melapor tanpa dialog."],
  ["Anda menemukan alur layanan yang memakan waktu dua kali lipat karena verifikasi berlapis.", "Memetakan hambatan dan mengajukan usulan penyederhanaan berbasis data.", "Menghina alur lama.", "Menunggu instruksi.", "Menghentikan verifikasi.", "Menyalahkan pembuat alur."],
  ["Warga tidak mampu membayar biaya yang wajib namun layanan mendesak.", "Menjelaskan skema keringanan atau pembebasan yang tersedia.", "Membebas tanpa syarat.", "Menolak layanan.", "Menunggu surat miskin.", "Membantu pribadi."],
  ["Atasan memberi umpan balik keras tentang pekerjaan Anda.", "Mencatat poin perbaikan, menanyakan contoh, dan memperbaiki pada tugas berikutnya.", "Membalas dengan kritik atasan.", "Diam lalu melanda.", "Menyalahkan alat kerja.", "Menghindari atasan."],
  ["Warga mengancam menyuap agar dokumen cepat.", "Menolak tegas, mencatat peristiwa, dan meneruskan ke unit integritas.", "Menerima lalu melapor.", "Menolak diam-diam.", "Meneruskan ke rekan.", "Meminta lebih besar."],
  ["Tim kehilangan kinerja karena alat kerja rusak lama.", "Mendokumentasikan dampak dan mengajukan pengadaan dengan prioritas jelas.", "Menunggu alat baru.", "Mengeluh tiap hari.", "Menyalahkan unit pengadaan.", "Menurunkan target."],
  ["Warga menuntut layanan di luar wilayah kewenangan Anda.", "Menjelaskan batas kewenangan dan mengarahkan dengan alamat serta dokumen yang diperlukan.", "Menolak singkat.", "Menerima berkas lalu diam.", "Membuat surat palsu.", "Menunggu warga menyerah."],
  ["Rapat berakhir tanpa keputusan karena semua membela posisi masing-masing.", "Mengusulkan kriteria keputusan bersama sebelum memasuki substansi.", "Memaksa putusan mayoritas.", "Menunda semua pembahasan.", "Membicangkan di luar.", "Menerima tanpa keputusan."],
  ["Anda menemukan data warga tercecer di printer umum.", "Mengamankan dokumen dan mengusulkan petunjuk pencetakan aman.", "Membiarkan di printer.", "Membawa diam-diam.", "Membuang dokumen.", "Menyebarkan ke grup."],
  ["Atasan meminta Anda bekerja lembur tanpa kompensasi berulang kali.", "Menyampaikan beban dan dampak dengan data, menegosiasikan kompensasi atau pengurangan beban.", "Menerima diam-diam.", "Menolak keras.", "Mengerjakan asal-asalan.", "Mengeluh di media."],
  ["Warga menolak berpindah loket karena tidak percaya petugas baru.", "Memperkenalkan diri, menunjukkan kesiapan, dan meminta bantuan rekan lama mengantar.", "Memaksa warga pindah.", "Membiarkan antrean macet.", "Menunggu rekan lama.", "Menyerah pada keluhan."],
  ["Anda sadar laporan yang telah dikirim mengandung salah hitung.", "Segera memberitahu atasan dengan koreksi dan penjelasan pencegahan.", "Menunggu ketahuan.", "Mengubah diam-diam.", "Menyalahkan sumber data.", "Mengabaikan kesalahan."],
  ["Warga difabel intelektual membutuhkan layanan yang sama di loket Anda.", "Menyederhanakan penjelasan, memakai bahan visual, dan memastikan pemahaman.", "Meminta pendamping terus.", "Melayani seadanya.", "Menunda ke besok.", "Menolak dengan alasan sulit."],
  ["Rekan sering meminjam alat kerja Anda tanpa izin.", "Menyepakati aturan pinjam yang jelas dan mencatat pemakaian.", "Menyita alat.", "Melapor segera.", "Membiarkan.", "Menyembunyikan alat."],
  ["Warga menuntut kecepatan dengan menekan jaringan kenalannya.", "Menegaskan semua nasabah diperlakukan setara sesuai urutan.", "Mempercepat untuknya.", "Menolak dengan nada tinggi.", "Membiarkan antrean tahu.", "Menghentikan layanan."],
  ["Anda diberi kepercayaan memimpin proyek lintas unit yang belum pernah Anda kerjakan.", "Menyusun rencana, memetakan kompetensi tim, dan meminta pendampingan ahli.", "Menolak karena baru.", "Menerima tanpa rencana.", "Menyalin proyek lama.", "Menunda hingga instruksinya."],
  ["Warga menyebarkan tangkapan layar layanan Anda tanpa konteks.", "Menjelaskan konteks penuh dengan saluran resmi dan berita kegiatan.", "Membalas dengan sinis.", "Menunggu tren mereda.", "Melaporkan semua akun.", "Menutup komentar."],
  ["Atasan menggantikan SOP dengan kebiasaan baru yang belum tertulis.", "Meminta penegasan tertulis agar pelaksanaan jelas dan terdokumentasi.", "Mengikuti tanpa tanya.", "Menolak mengikuti.", "Mencampur SOP lama dan baru.", "Membicarkan di grup."],
  ["Warga tua salah loket dan sudah menunggu lama.", "Mengantar dan memastikan diterima petugas yang benar dengan catatan antrean.", "Menunjuk arah saja.", "Meminta warga mengulang antrean.", "Melayani di loket Anda meski di luar kewenangan.", "Mengabaikan."],
];

// ===== Bank TKP level 5 (skenario kompleks) =====
const TKP_L5 = [
  ["Krisis: banjir menutup kantor, warga membutuhkan dokumen darurat hari ini.", "Menyiapkan layanan darurat di titik aman dengan koordinasi tim dan catatan antrean.", "Menunggu air surut.", "Melayani sendirian tanpa protokol.", "Menutup semua saluran informasi.", "Meneruskan semua ke pusat."],
  ["Kebijakan baru menurunkan angka layanan Anda tetapi warga lebih puas di unit lain.", "Mempelajari praktik unit lain, mengadaptasi yang relevan, dan memaparkan hasil ke atasan.", "Membela angka lama.", "Mengeluh tentang metode baru.", "Menunggu evaluasi tahunan.", "Menyalahkan unit lain."],
  ["Anda memimpin tim dengan anggota senior yang menolak arahan Anda.", "Mengajak diskusi peran dan ekspektasi, membagi kewenangan sesuai kekuatan.", "Memaksa hierarki.", "Menyerahkan semua pada senior.", "Melaporkan senioritas.", "Menghindari memberi arahan."],
  ["Warga miskin terjebak birokrasi biaya untuk hak dasarnya.", "Menyusun jalur keringanan berbasis data kelayakan dan mengusulkan kebijakan.", "Mengabaikan kasus.", "Membantu pribadi tanpa prosedur.", "Menunggu surat edaran.", "Meneruskan kasus tanpa usulan."],
  ["Proyek lintas unit berbenturan data; dua unit mengklaim versi berbeda.", "Menyepakati definisi data dan sumber tunggal melalui forum bersama.", "Memaksa versi unit Anda.", "Menunggu atasan memutuskan.", "Menggunakan versi populer.", "Menunda proyek."],
  ["Warga menyebarkan video antrean panjang dengan narasi negatif.", "Mempublikasikan data antrean, perbaikan yang dilakukan, dan saluran pengaduan.", "Meminta video dihapus.", "Menyalahkan warga.", "Menutup komentar.", "Menunggu isu mereda."],
  ["Anda menemukan penyimpangan anggaran yang melibatkan atasan langsung.", "Mendokumentasikan bukti dan melaporkan melalui saluran integritas resmi.", "Menghadapi langsung tanpa bukti.", "Menunggu ketahuan.", "Membicarkan ke rekan.", "Mengabaikan demi karier."],
  ["Tenggat proyek bertabrakan dengan kebutuhan mendesak warga.", "Memprioritaskan dampak warga dan menegosiasikan ulang tenggat proyek dengan data.", "Memilih proyek demi kinerja.", "Mengabaikan warga.", "Menunda keduanya.", "Mengerjakan keduanya asal."],
  ["Atasan baru menuntut format laporan yang menyulitkan warga.", "Menyampaikan dampak pada warga dengan data dan mengusulkan format hybrid.", "Mengikuti tanpa suara.", "Menolak format.", "Membuat dua versi diam-diam.", "Menunda laporan."],
  ["Tim tersebar kota berbeda dengan koneksi tidak merata.", "Menyusun ritme rapat async dengan catatan keputusan yang jelas.", "Mewajibkan rapat video harian.", "Menunggu semua terhubung.", "Membuka grup pribadi.", "Menunda proyek."],
  ["Warga difabel meminta layanan di luar jam karena transportasi khusus.", "Menyusun jadwal layanan inklusif dengan catatan dan persetujuan atasan.", "Melayani diam-diam.", "Menolak karena jam.", "Menerima tanpa sistem.", "Meneruskan ke khusus tanpa alternatif."],
  ["Kolaborator menjanjikan cepat namun berulang kali gagal.", "Menyusun kesepakatan komitmen dan titik kendali berkala.", "Membalikkan pekerjaan.", "Mengeluh ke atasan.", "Menunggu.", "Mengambil alih diam-diam."],
  ["Rencana anggaran menekan pos layanan yang paling dibutuhkan warga.", "Menyusun proposal alternatif dengan data dampak layanan dan prioritas warga.", "Menerima anggaran.", "Mengalihkan pos lain diam-diam.", "Menunda semua layanan.", "Mengeluh di forum."],
  ["Warga menuntut kepastian hukum yang di luar wewenang Anda.", "Menjelaskan batas wewenang dan mengarahkan ke jalur resmi dengan pendampingan.", "Menjanjikan hasil.", "Menolak singkat.", "Meneruskan tanpa penjelasan.", "Membuat surat tebak-tebakan."],
  ["Anda menemukan rekan menyiasati sistem untuk mempercepat kerabat.", "Mengingatkan dan mencatat; bila berulang, melaporkan melalui integritas.", "Membantunya sekali.", "Membisikkan ke orang lain.", "Mengabaikan.", "Mengikuti caranya."],
  ["Kebijakan pusat tidak cocok kondisi daerah Anda.", "Menyusun usulan penyesuaian implementasi dengan data lapangan.", "Melaksanakan paksa.", "Mengabaikan kebijakan.", "Menunggu revisi.", "Membuat kebijakan sendiri."],
  ["Warga senior menolak sistem digital yang dipaksakan.", "Menyediakan jalur terbantu dan jalur digital berdampingan dengan edukasi bertahap.", "Memaksa digital.", "Menutup jalur lama.", "Mengabaikan keluhan.", "Menunda digitalisasi."],
  ["Anda dituduh pilih kasih oleh warga yang gagal lengkapi dokumen.", "Membuka catatan persyaratan yang sama untuk semua dan menawarkan pendampingan.", "Membalas tuduhan.", "Menutup loket.", "Meneruskan ke hukum.", "Membisikkan ke rekan."],
  ["Rapat lintas lembaga macet karena terminologi berbeda.", "Mengusulkan glosarium bersama sebelum melanjutkan substansi.", "Memaksakan istilah Anda.", "Menunda tanpa solusi.", "Mengikuti mayoritas.", "Membuat istilah baru."],
  ["Warga terancam kehilangan hak karena kesalahan arsip lembaga.", "Menelusuri arsip, memulihkan hak sesuai bukti, dan mengusulkan perbaikan arsip.", "Menunggu audit.", "Meminta warga menerima.", "Membuat arsip baru.", "Meneruskan kasus tanpa tindakan."],
  ["Atasan menolak usulan Anda yang berbasis data kuat.", "Meminta masukan keberatan secara terbuka dan menawarkan uji kecil terlebih dahulu.", "Membalikkan keputusan.", "Membicarakan di forum lain.", "Menunggu atasan berganti.", "Mengabaikan usulan."],
  ["Warga mengancam mogok layanan karena kebijakan baru.", "Membuka forum pendengaran, memetakan dampak, dan mengusulkan penyesuaian bertahap.", "Mengabaikan ancaman.", "Membalikkan kebijakan.", "Memanggil aparat.", "Menutup forum."],
  ["Rekan tim mengunggah keluhan kerja di media sosial.", "Mengajaknya membicarakan langsung dan menawarkan saluran internal yang tersedia.", "Membalas di media.", "Melaporkan segera.", "Mengabaikan.", "Mengikuti contohnya."],
  ["Warga butuh segera namun dokumen bermasalah dan tidak bisa diperbaiki hari ini.", "Menjelaskan kendala, menyusun jalur penyelesaian bertahap dengan tanda terima.", "Menolak berkas.", "Menerima berkas rusak.", "Membuat dokumen pengganti.", "Menunda tanpa penjelasan."],
  ["Konflik personal dua rekan memengaruhi kerja tim.", "Memfasilitasi pertemuan pemulihan dengan fokus pada tugas, bukan pribadi.", "Mendampingi salah satu.", "Melaporkan keduanya.", "Menunggu mereda.", "Membatasi interaksi."],
  ["Sistem nasional mengalami gangguan berkepanjangan.", "Menyusun prosedur manual sementara dengan pengawasan kualitas dan pencatatan.", "Menutup layanan.", "Menerima data tebak.", "Menunggu normal.", "Menyalahkan pusat."],
  ["Kolaborator lintas unit menuntut kepemilikan hasil kerja bersama.", "Menyepakati daftar kontribusi dan pencantuman kredit secara tertulis di awal proyek.", "Menuntut kepemilikan penuh.", "Mengabaikan klaim.", "Membagikan tanpa catatan.", "Menunda publikasi hasil."],
  ["Warga menolak hasil layanan dan menuntut petugas lain.", "Menjelaskan hasil dan hak saran keberatan tanpa merendahkan keputusan.", "Meneruskan tanpa penjelasan.", "Menolak berbicara.", "Membalikkan hasil.", "Menunggu petugas lain."],
  ["Anda diminta memilih antara target kinerja dan kualitas layanan.", "Mengusulkan definisi target yang memuat kualitas layanan dengan data.", "Memilih target demi reputasi.", "Memilih kualitas tanpa laporan.", "Menunda keduanya.", "Menerima keduanya setengah."],
  ["Warga menyampaikan kritik pedas di forum publik tentang sikap rekan Anda.", "Menindaklanjuti secara internal, memverifikasi, dan berbagi perbaikan ke publik.", "Membela rekan membuta.", "Mengabaikan kritik.", "Menyalahkan warga.", "Membalas di forum."],
  ["Perubahan sistem datang tanpa pelatihan dan tenggat dekat.", "Menyusun pelatihan kilat berbasis kasus dan pendampingan antartim.", "Memaksa belajar mandiri.", "Menunda penggunaan.", "Membalikkan tugas.", "Menunggu pelatihan resmi."],
  ["Warga mengajukan permohonan dengan dokumen yang hampir habis masa berlaku.", "Memproses dengan catatan kedaluwarsa dan memberi opsi pembaruan yang jelas.", "Menolak berkas.", "Menerima tanpa catatan.", "Meminta dokumen baru tanpa opsi.", "Meneruskan kasus."],
  ["Anda diminta menyembunyikan keterlambatan proyek dari publik.", "Menyarankan pelaporan jujur dengan rencana mitigasi yang jelas.", "Menyembunyikan.", "Melaporkan tanpa rencana.", "Menyalahkan vendor.", "Menunda publikasi tanpa rencana."],
  ["Tim kecil menghadapi target besar dengan sumber daya terbatas.", "Memetakan prioritas dampak dan mengusulkan sumber daya tambahan berbasis data.", "Menerima target tanpa rencana.", "Menolak target.", "Menyalahkan anggota.", "Menurunkan kualitas diam-diam."],
  ["Warga menolak hadir karena jarak; layanan wajib tatap muka.", "Menyusun layanan berkeliling atau daring dengan tetap menjaga verifikasi.", "Memaksa hadir.", "Menutup layanan daerah.", "Menunda verifikasi.", "Menerima tanpa verifikasi."],
  ["Atasan meminta rekomendasi pribadi Anda untuk posisi tim.", "Menyusun rekomendasi berbasis kinerja dan kebutuhan peran yang terbuka.", "Merekomendasikan kerabat.", "Menolak tanpa data.", "Merekomendasikan semua.", "Meneruskan tanpa telaah."],
  ["Warga menuntut ganti rugi karena layanan yang merugikan.", "Menindaklanjuti hak pengajuan melalui jalur resmi dan memastikan prosesnya jelas.", "Menolak tuntutan.", "Menjanjikan pembayaran.", "Meneruskan diam-diam.", "Menunda kasus."],
  ["Anda menemukan layanan sejenis di unit lain jauh lebih cepat.", "Menjawab dengan pemetaan praktik terbaik dan mengusulkan penyesuaian proses.", "Membela proses lama.", "Menunggu instruksi.", "Membuat proses sendiri.", "Menyalahkan sistem."],
  ["Kebijakan berdampak pada kelompok rentan belum terpetakan.", "Mengusulkan kajian dampak kelompok sebelum implementasi.", "Melaksanakan kebijakan.", "Menunda tanpa usulan.", "Menyalahkan pusat.", "Mengabaikan kelompok."],
  ["Warga menawarkan jasa pribadi kepada Anda demi kecepatan layanan.", "Menolak, mencatat, dan menerapkan proses standar dengan transparansi antrean.", "Menerima lalu menolak.", "Menerima diam-diam.", "Menaikkan harga.", "Menyalahkan sistem antrean."],
  ["Anda memimpin rapat yang dipanaskan dua pihak.", "Menetapkan agenda, giliran bicara, dan kriteria keputusan sebelum substansi.", "Memaksa keputusan cepat.", "Menunda rapat.", "Memihak mayoritas suara.", "Membicarkan luar rapat."],
  ["Warga menolak membayar karena pernah merasa dilayani buruk.", "Menjawab keluhan dengan perbaikan konkret dan tetap menjelaskan kewajiban.", "Menghapus kewajiban.", "Menaikkan denda.", "Menutup keluhan.", "Menunda pembayaran."],
  ["Kebijakan baru membuat rekan senior tertekan dan kinerjanya turun.", "Mengajak membicarakan beban dan menawarkan pendampingan belajar bersama.", "Melaporkan kinerjanya.", "Membalikkan tugas.", "Mengabaikan.", "Mengambil alih pekerjaannya."],
  ["Warga menuntut layanan sekelas VIP karena kenalan pejabat.", "Menegaskan layanan setara berdasar urutan dan ketentuan.", "Memfasilitasi VIP.", "Menolak dengan nada tinggi.", "Mengeluh ke rekan.", "Menutup layanan."],
  ["Data warga bocor karena kelemahan sistem pihak ketiga.", "Mengamankan data, memberitahu yang terdampak, dan mengusulkan audit vendor.", "Membungkam kasus.", "Menyalahkan vendor.", "Menunggu audit pusat.", "Mengabaikan."],
];

// ===== TIU parametrik =====
function tiuBank(level) {
  const out = [];
  const mk = (q, correct, others, explanation) => ({ q, correct, others, explanation });
  const seedRange = level === 4 ? [12, 480] : [18, 960];
  const base = seedRange[0];
  const step = level === 4 ? 7 : 11;

  // 14 soal numerik dihitung programatik
  for (let i = 0; i < 14; i += 1) {
    const harga = (base + i * step) * (level === 4 ? 1.3 : 1.7);
    const hargaAsli = Math.round(harga);
    const diskon1 = level === 4 ? 0.15 : 0.1;
    const diskon2 = level === 4 ? 0.1 : 0.05;
    const akhir = Math.round(hargaAsli * (1 - diskon1) * (1 - diskon2));
    out.push(mk(
      `Barang seharga Rp${hargaAsli} diberi diskon ${diskon1 * 100}% lalu diskon ${diskon2 * 100}% dari harga setelah diskon pertama. Harga akhir adalah`,
      `Rp${akhir}`,
      [`Rp${akhir + (level === 4 ? 12 : 20)}`, `Rp${akhir - (level === 4 ? 9 : 15)}`, `Rp${Math.round(hargaAsli * (1 - diskon1 - diskon2))}`, `Rp${Math.round(hargaAsli * (1 - diskon1) * (1 - diskon2) * 1.05)}`],
      `Harga setelah diskon 1 = Rp${Math.round(hargaAsli * (1 - diskon1))}; setelah diskon 2 = Rp${akhir}.`
    ));
  }
  // 8 deret
  const mulai = level === 4 ? 3 : 2;
  for (let i = 0; i < 8; i += 1) {
    const d = mulai + i + (level === 4 ? 2 : 1);
    const a = mulai + i;
    const b = a + d, c = b + d, e = c + d;
    const jawab = e + d;
    out.push(mk(
      `Deret: ${a}, ${b}, ${c}, ${e}, ... Nilai berikutnya adalah`,
      `${jawab}`,
      [`${jawab + 1}`, `${jawab - d}`, `${e + d + (level === 4 ? 3 : 2)}`, `${jawab + d}`],
      `Selisih tetap ${d}; ${e} + ${d} = ${jawab}.`
    ));
  }
  // 8 logika/silogisme unik; setiap item memiliki kesimpulan yang dapat diuji.
  const logika = level === 5 ? [
    ["Semua auditor yang teliti memeriksa bukti. Raka auditor yang teliti. Kesimpulannya", "Raka memeriksa bukti", "Raka mengabaikan bukti", "Raka bukan auditor", "Semua pemeriksa adalah auditor", "Tidak dapat disimpulkan"],
    ["Jika arsip digital tervalidasi maka statusnya aktif. Status arsip Y tidak aktif. Kesimpulannya", "Arsip Y tidak tervalidasi", "Arsip Y tervalidasi", "Arsip Y pasti terhapus", "Semua arsip tidak aktif", "Tidak dapat disimpulkan"],
    ["Sebagian analis mengikuti pelatihan. Semua peserta pelatihan mengisi evaluasi. Dapat disimpulkan", "Sebagian analis mengisi evaluasi", "Semua analis mengikuti pelatihan", "Tidak ada analis mengisi evaluasi", "Evaluasi hanya untuk instruktur", "Tidak dapat disimpulkan"],
    ["Tidak ada laporan tanpa sumber yang dapat diaudit. Laporan Z dapat diaudit. Kesimpulannya", "Laporan Z memiliki sumber", "Laporan Z tidak memiliki sumber", "Semua sumber dapat diaudit", "Laporan Z pasti benar", "Tidak dapat disimpulkan"],
    ["Semua koordinator yang ditugaskan menerima mandat tertulis. Sari koordinator yang ditugaskan. Kesimpulannya", "Sari menerima mandat tertulis", "Sari menolak mandat", "Sari bukan koordinator", "Semua penerima mandat koordinator", "Tidak dapat disimpulkan"],
    ["Jika pengawasan aktif maka temuan dicatat. Tidak ada temuan yang dicatat. Kesimpulannya", "Pengawasan tidak aktif", "Pengawasan aktif", "Temuan pasti tidak ada", "Catatan pasti hilang", "Tidak dapat disimpulkan"],
    ["Semua keputusan yang sah memiliki dasar kewenangan. Keputusan K sah. Kesimpulannya", "Keputusan K memiliki dasar kewenangan", "Keputusan K tidak sah", "Semua dasar kewenangan keputusan K", "Keputusan K tidak perlu dicatat", "Tidak dapat disimpulkan"],
    ["Sebagian dokumen dipindai. Semua dokumen yang dipindai diberi indeks. Kesimpulannya", "Sebagian dokumen diberi indeks", "Semua dokumen dipindai", "Tidak ada dokumen berindeks", "Indeks hanya untuk dokumen lama", "Tidak dapat disimpulkan"],
  ] : [
    ["Semua pegawai disiplin datang lebih awal. Rina pegawai disiplin. Kesimpulannya", "Rina datang lebih awal", "Rina datang terlambat", "Rina bukan pegawai", "Semua yang datang awal pegawai", "Tidak dapat disimpulkan"],
    ["Jika layanan cepat maka warga puas. Warga tidak puas. Kesimpulannya", "Layanan tidak cepat", "Layanan cepat", "Warga salah puas", "Tidak dapat disimpulkan", "Warga bukan warga"],
    ["Sebagian petugas ramah. Semua ramah mendapat apresiasi. Dapat disimpulkan", "Sebagian petugas mendapat apresiasi", "Semua petugas ramah", "Petugas tidak ramah tidak mendapat apresiasi", "Apresiasi hanya untuk ramah", "Tidak dapat disimpulkan"],
    ["Tidak ada layanan yang lambat diberi bintang. Layanan X diberi bintang. Kesimpulannya", "Layanan X tidak lambat", "Layanan X lambat", "Semua layanan diberi bintang", "Bintang hanya untuk cepat", "Tidak dapat disimpulkan"],
    ["Semua peserta terdaftar menerima kartu. Dita peserta terdaftar. Kesimpulannya", "Dita menerima kartu", "Dita tidak terdaftar", "Semua penerima kartu peserta", "Dita menerima dua kartu", "Tidak dapat disimpulkan"],
    ["Jika alarm aktif maka lampu merah menyala. Lampu merah tidak menyala. Kesimpulannya", "Alarm tidak aktif", "Alarm aktif", "Lampu pasti rusak", "Alarm tidak memiliki listrik", "Tidak dapat disimpulkan"],
    ["Semua buku referensi berindeks. Buku X adalah buku referensi. Kesimpulannya", "Buku X berindeks", "Buku X bukan referensi", "Semua buku berindeks", "Indeks hanya untuk buku X", "Tidak dapat disimpulkan"],
    ["Sebagian petugas mengikuti pelatihan. Semua peserta pelatihan mengisi evaluasi. Kesimpulannya", "Sebagian petugas mengisi evaluasi", "Semua petugas ikut pelatihan", "Tidak ada petugas mengisi evaluasi", "Evaluasi hanya untuk atasan", "Tidak dapat disimpulkan"],
  ];
  for (const item of logika) {
    out.push(mk(item[0], item[1], [item[2], item[3], item[4], item[5]], `Kesimpulan sah mengikuti pola pernyataan: ${item[1]}.`));
  }
  // 5 rasio perbandingan
  for (let i = 0; i < 5; i += 1) {
    const a = (level === 4 ? 3 : 2) + i;
    const b = (level === 4 ? 5 : 3) + i;
    const c = (level === 4 ? 60 : 90) + i * (level === 4 ? 10 : 15);
    const jawab = c * a;
    out.push(mk(
      `Perbandingan gaji A : B = ${a} : ${b}. Jika total gaji keduanya Rp${c * (a + b)}, gaji A adalah`,
      `Rp${jawab * (a + b) / (a + b) * 1}`.replace(/\.\d+/, ""),
      [`Rp${c * b}`, `Rp${jawab + (level === 4 ? 11 : 17)}`, `Rp${jawab - (level === 4 ? 13 : 9)}`, `Rp${jawab + (level === 4 ? 25 : 31)}`],
      `Satu bagian bernilai Rp${c}; gaji A = ${a} × Rp${c} = Rp${jawab}.`
    ));
  }
  return out;
}

// ===== Rakit set =====
function rotateOptions(correct, distractors, shift) {
  const values = [correct, ...distractors];
  return values.map((_, index) => values[(index + shift) % values.length]);
}

function buildSet(level) {
  const twk = level === 4 ? TWK_L4 : TWK_L5;
  const tiu = tiuBank(level);
  const tkp = level === 4 ? TKP_L4 : TKP_L5;
  if (twk.length < BLUEPRINT.TWK || tiu.length < BLUEPRINT.TIU || tkp.length < BLUEPRINT.TKP) {
    throw new Error(`Bank level ${level} kurang: TWK ${twk.length}, TIU ${tiu.length}, TKP ${tkp.length}`);
  }
  const questions = [];
  const mkId = (cat, i) => `TRY-L${level}-${cat}-${String(i + 1).padStart(2, "0")}`;

  twk.slice(0, BLUEPRINT.TWK).forEach((item, i) => {
    const optionTexts = rotateOptions(item[1], [item[2], item[3], item[4]], i % 4);
    const correctOptionId = "ABCD"[optionTexts.indexOf(item[1])];
    questions.push({
      schemaVersion: "1.0", id: mkId("TWK", i), version: 1, category: "TWK",
      subcategory: "Wawasan kebangsaan", competencyId: "twk-konstitusi", difficulty: level,
      question: item[0],
      options: optionTexts.map((text, j) => ({ id: "ABCD"[j], text })),
      correctOptionId,
      explanation: `Kunci ${correctOptionId} — ${item[1]}.`,
      solutionSteps: [`Pilihan ${correctOptionId} paling sesuai dengan prinsip yang ditanyakan: ${item[1]}.`],
      estimatedTimeSeconds: level === 4 ? 90 : 105, sourceType: "draft-editorial",
      sourceReference: null, media: [], status: "DRAFT",
    });
  });

  tiu.slice(0, BLUEPRINT.TIU).forEach((item, i) => {
    const text = item.correct;
    const others = item.others.filter((o) => o !== text).slice(0, 3);
    const optionTexts = rotateOptions(text, others, i % 4);
    const correctOptionId = "ABCD"[optionTexts.indexOf(text)];
    questions.push({
      schemaVersion: "1.0", id: mkId("TIU", i), version: 1, category: "TIU",
      subcategory: "Numerik", competencyId: "tiu-hitung", difficulty: level,
      question: item.q,
      options: optionTexts.map((t, j) => ({ id: "ABCD"[j], text: t })),
      correctOptionId,
      explanation: `Kunci ${correctOptionId} — ${item.explanation}`,
      solutionSteps: [item.explanation],
      estimatedTimeSeconds: level === 4 ? 75 : 90, sourceType: "draft-editorial",
      sourceReference: null, media: [], status: "DRAFT",
    });
  });

  tkp.slice(0, BLUEPRINT.TKP).forEach((item, i) => {
    const optionTexts = rotateOptions(item[1], [item[2], item[3], item[4], item[5]], i % 5);
    const bestOptionId = "ABCDE"[optionTexts.indexOf(item[1])];
    // item[1..5] ditulis urut bobot 5..1; bobot mengikuti teks, bukan huruf setelah diputar.
    const optionScores = Object.fromEntries(optionTexts.map((text, optionIndex) => ["ABCDE"[optionIndex], 6 - item.indexOf(text, 1)]));
    questions.push({
      schemaVersion: "1.0", id: mkId("TKP", i), version: 1, category: "TKP",
      subcategory: "Layanan publik", competencyId: "tkp-layanan", difficulty: level,
      question: `${item[0]} Apa tindakan Anda?`,
      options: optionTexts.map((text, j) => ({ id: "ABCDE"[j], text })),
      optionScores,
      explanation: `Opsi ${bestOptionId} paling kuat karena ${item[1].toLowerCase()} Tindakan itu langsung merespons situasi, tetap sesuai prosedur, dan menjaga tindak lanjut.`,
      solutionSteps: [`Bandingkan setiap opsi dengan kebutuhan pada skenario: ${item[1]}`],
      estimatedTimeSeconds: level === 4 ? 75 : 90, sourceType: "draft-editorial",
      sourceReference: null, media: [], status: "DRAFT",
    });
  });

  return {
    schemaVersion: "1.0",
    setId: `tryout-skd-l${level}-s01`,
    title: `Tryout SKD Level ${level} Set 01`,
    examType: "tryout-skd",
    level,
    status: "DRAFT",
    version: 1,
    sourceIds: ["draft-editorial-menunggu-review"],
    blueprint: { ...BLUEPRINT },
    questionCount: questions.length,
    questions,
  };
}

export function authorDraftSets() {
  const outDir = join(REPO_ROOT, "curriculum", "tryouts", "sets");
  const forceRefresh = process.argv.includes("--refresh");
  mkdirSync(outDir, { recursive: true });
  const written = [];
  for (const level of [4, 5]) {
    const existingPath = join(outDir, `tryout-skd-l${level}-s01.json`);
    if (existsSync(existingPath)) {
      try {
        const existing = JSON.parse(readFileSync(existingPath, "utf8"));
        if (existing.status === "VALIDATED" && !forceRefresh) {
          written.push(existing.setId);
          continue;
        }
      } catch {
        // Tulis ulang bila snapshot lama rusak; validator akan memeriksa hasilnya.
      }
    }
    const set = buildSet(level);
    writeFileSync(existingPath, JSON.stringify(set, null, 1), "utf8");
    written.push(set.setId);
  }
  return written;
}

export function main() {
  const ids = authorDraftSets();
  console.log(`author-tryout-level45: set DRAFT ditulis: ${ids.join(", ")} (menunggu review semantik)`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
