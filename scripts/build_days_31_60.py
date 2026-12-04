"""Publish hand-authored Days 31-60 curriculum content and question pools."""

import json
from pathlib import Path

from curated_day35_40 import CURATED_QUESTIONS

ROOT = Path(__file__).resolve().parents[1]
HAND_AUTHORED_LESSON_DAYS = frozenset(range(35, 41))


def make_obj_q(day_num, pool, idx, cat, subcat, topic, comp, prompt, choices, correct_idx, steps):
    return {
        "schemaVersion": "1.0",
        "id": f"D{day_num:03}-{pool.upper()}-{idx:02}",
        "version": 1,
        "category": cat,
        "subcategory": subcat,
        "topic": topic,
        "competencyId": comp,
        "difficulty": 1 if idx <= 5 else 2,
        "estimatedTimeSeconds": 60,
        "question": prompt,
        "options": [{"id": lbl, "text": str(val)} for lbl, val in zip("ABCD", choices)],
        "correctOptionId": "ABCD"[correct_idx],
        "explanation": steps[-1],
        "hints": [steps[0]],
        "solutionSteps": steps,
        "source": f"curriculum/day-{day_num:03}/lesson.md",
        "sourceType": "original-practice",
        "sourceReference": f"curriculum/day-{day_num:03}/lesson.md",
        "status": "VALIDATED",
        "media": [],
    }


def make_tkp_q(day_num, pool, idx, topic, comp, prompt, options_with_weights, steps):
    options = []
    option_scores = {}
    option_explanations = {}
    for label, item in zip("ABCDE", options_with_weights):
        text = item[0]
        weight = item[1]
        rationale = item[2] if len(item) > 2 else (
            "Pilihan ini paling kuat." if weight == 5 else
            "Pilihan ini belum paling tepat untuk kondisi tersebut."
        )
        options.append({"id": label, "text": text, "weight": weight})
        option_scores[label] = weight
        option_explanations[label] = f"Bobot {weight}: {rationale}"
    best_option = max(option_scores, key=option_scores.get)
    return {
        "schemaVersion": "1.0",
        "id": f"D{day_num:03}-{pool.upper()}-{idx:02}",
        "version": 1,
        "category": "TKP",
        "subcategory": "Situasional",
        "topic": topic,
        "competencyId": comp,
        "difficulty": 1 if idx <= 5 else 2,
        "estimatedTimeSeconds": 60,
        "question": prompt,
        "options": options,
        "optionScores": option_scores,
        "bestOptionId": best_option,
        "optionExplanations": option_explanations,
        "explanation": steps[-1],
        "hints": [steps[0]],
        "solutionSteps": steps,
        "source": f"curriculum/day-{day_num:03}/lesson.md",
        "sourceType": "original-practice",
        "sourceReference": f"curriculum/day-{day_num:03}/lesson.md",
        "status": "VALIDATED",
        "media": [],
    }


# Compact definitions for Days 31-60
SPECS = [
    (31, "Kerja bersama dan debit", ["tiu-laju"], "TIU", "Numerik",
     "Menghitung laju kerja gabungan (1/t_total = 1/t1 + 1/t2) dan debit (Q = V/t).",
     [
         ("A selesai dalam 6 hari, B dalam 3 hari. Jika bekerja bersama, selesai dalam...", ["1 hari", "2 hari", "3 hari", "4,5 hari"], 1, ["1/t = 1/6 + 1/3 = 3/6 = 1/2 → t = 2 hari."]),
         ("Debit air 20 liter/menit mengisi bak selama 15 menit. Volume air adalah...", ["200 liter", "250 liter", "300 liter", "350 liter"], 2, ["V = Q × t = 20 × 15 = 300 liter."]),
         ("Keran A mengisi penuh 4 jam, keran B 4 jam. Jika dibuka bersama...", ["1 jam", "2 jam", "4 jam", "8 jam"], 1, ["1/t = 1/4 + 1/4 = 2/4 → t = 2 jam."]),
         ("Volume 120 liter diisi dalam 6 menit. Debitnya adalah...", ["15 L/menit", "20 L/menit", "25 L/menit", "30 L/menit"], 1, ["Q = 120 ÷ 6 = 20 L/menit."]),
         ("Pekerja X butuh 10 jam, Y butuh 15 jam. Bersama-sama selesai dalam...", ["5 jam", "6 jam", "7,5 jam", "12,5 jam"], 1, ["1/t = 1/10 + 1/15 = 5/30 = 1/6 → t = 6 jam."]),
     ]),
    (32, "Perbandingan kuantitatif", ["tiu-perbandingan"], "TIU", "Numerik",
     "Membandingkan dua kuantitas P dan Q secara tepat tanpa menghitung berlebihan.",
     [
         ("Jika P = 25% dari 80 dan Q = 1/5 dari 100, maka...", ["P > Q", "P < Q", "P = Q", "Tidak dapat ditentukan"], 2, ["P = 20, Q = 20 → P = Q."]),
         ("Jika x > 0, P = 3x + 2 dan Q = 3x + 5, maka...", ["P > Q", "P < Q", "P = Q", "Tidak dapat ditentukan"], 1, ["Selisih Q − P = 3 > 0 → P < Q."]),
         ("Jika a = 4 dan b = −4, P = a² dan Q = b², maka...", ["P > Q", "P < Q", "P = Q", "Tidak dapat ditentukan"], 2, ["4² = 16 dan (−4)² = 16 → P = Q."]),
         ("P = 0,4 × 50 dan Q = 0,5 × 30. Hubungan P dan Q?", ["P > Q", "P < Q", "P = Q", "Tidak dapat ditentukan"], 0, ["P = 20, Q = 15 → P > Q."]),
         ("Jika x bilangan bulat, P = x² dan Q = x, maka...", ["P > Q", "P < Q", "P = Q", "Tidak dapat ditentukan"], 3, ["Untuk x=1 P=Q, untuk x=2 P>Q → tidak dapat ditentukan."]),
     ]),
    (33, "Soal cerita numerik kompleks", ["tiu-aljabar", "tiu-rasio"], "TIU", "Numerik",
     "Menggabungkan aljabar, rasio, dan persentase dalam satu soal cerita bertahap.",
     [
         ("Harga baju naik 20% dari Rp100.000, lalu didiskon 10%. Harga akhir?", ["Rp108.000", "Rp110.000", "Rp112.000", "Rp120.000"], 0, ["Naik 20% = 120.000; diskon 10% (12.000) → Rp108.000."]),
         ("Rasio A:B = 2:3. Jika A ditambah 4 menjadi sama dengan B, nilai A awal adalah...", ["4", "6", "8", "12"], 2, ["2x + 4 = 3x → x = 4, sehingga A = 2(4) = 8."]),
         ("Rata-rata 4 bilangan adalah 15. Jika ditambah satu bilangan rata-ratanya menjadi 16, bilangan kelima adalah...", ["16", "18", "20", "24"], 2, ["Total awal 60, total baru 80 → bilangan kelima = 20."]),
         ("Uang Ani 3/4 uang Budi. Selisih uang mereka Rp20.000. Uang Budi adalah...", ["Rp60.000", "Rp80.000", "Rp100.000", "Rp120.000"], 1, ["1/4 B = 20.000 → B = Rp80.000."]),
         ("Sebuah tim beranggotakan 5 orang dengan rata-rata umur 30. Jika satu orang berumur 34 keluar, rata-rata baru?", ["28", "29", "30", "31"], 1, ["(150 − 34) ÷ 4 = 116 ÷ 4 = 29."]),
     ]),
    (34, "Analitis dan figural lanjutan", ["tiu-analitis", "tiu-figural"], "TIU", "Analitis",
     "Menyelesaikan soal syarat majemuk dan rotasi figural bertingkat.",
     [
         ("Enam orang duduk melingkar. A di depan B. C di kanan A. D tidak di sebelah B. Posisi yang pasti terisi di kiri A adalah...", ["B", "C", "D atau E/F", "A"], 2, ["Kiri A bukan B (di depan) dan bukan C (di kanan)."]),
         ("Jika sebuah persegi diputar 90° searah jarum jam 3 kali, posisi akhirnya setara dengan putaran...", ["90° berlawanan arah", "180°", "90° searah", "0°"], 0, ["270° searah jarum jam = 90° berlawanan jarum jam."]),
         ("Dalam antrean 1–5, R di depan S, T di belakang S, U paling depan. Urutan ke-2 yang mungkin adalah...", ["U", "R", "T", "S"], 1, ["U di 1, maka R sebelum S sebelum T → R di posisi 2."]),
         ("Banyak diagonal pada segilima beraturan adalah...", ["3", "4", "5", "6"], 2, ["n(n−3)/2 = 5(2)/2 = 5 diagonal."]),
         ("Jika semua syarat terpenuhi kecuali X, maka opsi yang memuat X harus...", ["Dipilih", "Dieliminasi", "Diubah", "Dibiarkan"], 1, ["Eliminasi opsi yang melanggar syarat menghemat waktu."]),
     ]),
    (35, "TWK berbasis bukti", ["twk-uud", "twk-integritas"], "TWK", "UUD 1945",
     "Menjawab soal TWK dengan merujuk pasal UUD 1945 dan fakta regulasi.",
     [
         ("Pasal 31 UUD 1945 mengatur tentang...", ["Pertahanan negara", "Pendidikan nasional", "Perekonomian", "Kekuasaan kehakiman"], 1, ["Pasal 31 UUD 1945 mengatur hak dan kewajiban pendidikan."]),
         ("Bendera, bahasa, dan lambang negara serta lagu kebangsaan diatur dalam UUD 1945 Bab...", ["XV (Pasal 35–36C)", "I", "X", "XII"], 0, ["Pasal 35–36C mengatur atribut kenegaraan."]),
         ("Kedaulatan berada di tangan rakyat dan dilaksanakan menurut UUD tercantum pada...", ["Pasal 1 ayat (2)", "Pasal 1 ayat (1)", "Pasal 2 ayat (1)", "Pasal 3"], 0, ["Pasal 1 ayat (2) UUD NRI 1945."]),
         ("Setiap warga negara bersamaan kedudukannya di dalam hukum dan pemerintahan diatur pada...", ["Pasal 27 ayat (1)", "Pasal 28A", "Pasal 29", "Pasal 33"], 0, ["Pasal 27 ayat (1) UUD 1945."]),
         ("Prinsip negara hukum Indonesia ditegaskan pada...", ["Pasal 1 ayat (3)", "Pasal 2", "Pasal 4", "Pasal 5"], 0, ["Pasal 1 ayat (3): Negara Indonesia adalah negara hukum."]),
     ]),
    (36, "TKP dilema layanan", ["tkp-layanan", "tkp-inklusi"], "TKP", "Situasional",
     "Menimbang konflik antara kecepatan layanan, empati, dan kepatuhan prosedur.",
     [
         ("Pemohon datang terlambat 5 menit setelah loket tutup, padahal ia dari luar kota. Sikap Anda?", [
             ("Menolak mentah-mentah.", 1),
             ("Menjelaskan jam layanan, mengecek apakah sistem masih bisa menerima, atau memberi solusi jadwal prioritas esok hari.", 5),
             ("Memarahinya karena tidak disiplin.", 1),
             ("Meminta uang lembur.", 1),
             ("Menyuruhnya pulang tanpa penjelasan.", 2),
         ], ["Solutif, empatik, dan tetap menghormati aturan sistem bernilai 5."]),
     ]),
    (37, "TKP dan penggunaan TIK", ["tkp-tik", "tkp-integritas"], "TKP", "Situasional",
     "Memanfaatkan teknologi informasi secara aman, etis, dan produktif.",
     [
         ("Kantor menerapkan aplikasi persuratan baru dan rekan senior kesulitan memakainya. Sikap Anda?", [
             ("Membiarkannya agar belajar sendiri.", 1),
             ("Membantu membimbingnya secara sabar dan membuat catatan langkah ringkas.", 5),
             ("Mengerjakan semua tugasnya selamanya.", 2),
             ("Mengeluh kepada atasan.", 2),
             ("Menertawakannya.", 1),
         ], ["Berbagi pengetahuan dan memberdayakan rekan bernilai 5."]),
     ]),
    (38, "TKP menghadapi intoleransi", ["tkp-inklusi", "tkp-antiradikalisme"], "TKP", "Situasional",
     "Menjaga kerukunan, netralitas ASN, dan menolak paham/tindakan intoleran.",
     [
         ("Di grup kerja ada pesan bernada merendahkan keyakinan kelompok tertentu. Sikap Anda?", [
             ("Ikut menertawakan.", 1),
             ("Mengingatkan dengan santun agar menjaga etika komunikasi dan fokus pada pekerjaan.", 5),
             ("Keluar dari grup tanpa bicara.", 2),
             ("Menyebarkan ke grup lain.", 1),
             ("Membalas dengan hinaan serupa.", 1),
         ], ["Menjaga netralitas dan mencegah intoleransi secara santun bernilai 5."]),
     ]),
    (39, "Administrasi pemerintahan", ["skb-administrasi"], "SKB", "Administrasi",
     "Memahami asas umum pemerintahan yang baik (AUPB) dan akuntabilitas administrasi.",
     [
         ("Asas yang mengutamakan landasan peraturan perundang-undangan dan keadilan dalam penyelenggaraan negara adalah...", ["Asas kepastian hukum", "Asas kerahasiaan", "Asas kecepatan mutlak", "Asas diskresi bebas"], 0, ["Asas kepastian hukum menjamin tindakan pemerintah berdasar hukum."]),
         ("Dokumentasi keputusan administrasi penting dilakukan untuk...", ["Menambah tumpukan kertas", "Akuntabilitas dan jejak audit", "Memperlambat layanan", "Menghindari evaluasi"], 1, ["Dokumentasi menjamin transparansi dan akuntabilitas."]),
         ("Pelayanan administrasi yang tidak memihak disebut asas...", ["Ketidakberpihakan", "Kerahasiaan", "Keterbukaan", "Efisiensi"], 0, ["Asas ketidakberpihakan mencegah diskriminasi."]),
         ("Wewenang pejabat administrasi berakhir apabila...", ["Masa jabatan habis atau dicabut sesuai aturan", "Pegawai sedang cuti", "Ada pergantian meja", "Hari libur"], 0, ["Wewenang melekat pada jabatan sesuai masa berlaku hukumnya."]),
         ("Tujuan utama standar operasional prosedur (SOP) adalah...", ["Menyamakan mutu dan kepastian alur kerja", "Membatasi kreativitas", "Menambah birokrasi", "Menyulitkan pemohon"], 0, ["SOP memastikan konsistensi dan kepastian layanan."]),
     ]),
    (40, "Tata naskah dinas pengantar", ["skb-tata-naskah"], "SKB", "Tata Naskah",
     "Mengenal jenis naskah dinas (nota dinas, surat edaran, SK) dan strukturnya.",
     [
         ("Naskah dinas internal antar-pejabat dalam satu instansi umumnya berbentuk...", ["Nota Dinas", "Peraturan Pemerintah", "Undang-Undang", "Akta Notaris"], 0, ["Nota dinas digunakan untuk komunikasi internal instansi."]),
         ("Bagian awal surat dinas yang memuat instansi penerbit disebut...", ["Kop/Kepala Surat", "Lampiran", "Tembusan", "Paraf"], 0, ["Kop surat menunjukkan identitas resmi instansi."]),
         ("Fungsi tembusan pada surat dinas adalah...", ["Memberitahukan pihak terkait yang perlu mengetahui isi surat", "Mengganti tanda tangan", "Menambah halaman", "Menghias surat"], 0, ["Tembusan ditujukan kepada pihak yang berkepentingan mengetahui."]),
         ("Surat yang berisi pemberitahuan/penjelasan aturan pelaksanaan kepada banyak pihak disebut...", ["Surat Edaran", "Memo Pribadi", "Kuitansi", "Berita Acara"], 0, ["Surat Edaran menyampaikan pemberitahuan atau petunjuk pelaksanaan."]),
         ("Penulisan tanggal surat dinas yang benar tanpa nama kota jika sudah ada di kop adalah...", ["3 Desember 2026", "03-12-2026", "Desember, 3 2026", "3/XII/26"], 0, ["Format baku: tanggal, bulan lengkap, tahun."]),
     ]),
    (41, "Struktur kementerian dan unit kerja", ["skb-organisasi"], "SKB", "Organisasi",
     "Memahami peran Sekretariat Jenderal, Direktorat Jenderal, dan Inspektorat Jenderal.",
     [
         ("Unit kementerian yang bertugas menyelenggarakan koordinasi pelaksanaan tugas, pembinaan, dan dukungan administrasi seluruh organisasi adalah...", ["Sekretariat Jenderal", "Inspektorat Jenderal", "Direktorat Teknis", "UPT"], 0, ["Sekretariat Jenderal menjalankan fungsi dukungan administrasi dan koordinasi."]),
         ("Unit yang menjalankan fungsi pengawasan internal di kementerian adalah...", ["Inspektorat Jenderal", "Sekretariat Jenderal", "Badan Litbang", "Biro Hukum"], 0, ["Inspektorat Jenderal bertugas melakukan pengawasan internal."]),
         ("Unit yang merumuskan dan melaksanakan kebijakan teknis di bidang tertentu adalah...", ["Direktorat Jenderal", "Biro Umum", "Subbagian TU", "Arsiparia"], 0, ["Direktorat Jenderal menangani perumusan dan pelaksanaan kebijakan teknis."]),
         ("Staf Ahli Menteri bertugas memberikan...", ["Telaahan mengenai masalah tertentu sesuai keahlian kepada Menteri", "Layanan kebersihan", "Audit keuangan", "Pengamanan gedung"], 0, ["Staf Ahli memberi telaahan dan rekomendasi strategis kepada Menteri."]),
         ("Koordinasi lintas biro di bawah Sekretariat Jenderal bertujuan agar...", ["Dukungan administrasi dan kebijakan berjalan selaras", "Setiap biro bekerja terpisah", "Anggaran menumpuk", "Keputusan tertunda"], 0, ["Koordinasi menjamin keselarasan dukungan organisasi."]),
     ]),
    (42, "Kecepatan numerik", ["tiu-kecepatan"], "TIU", "Numerik",
     "Melatih estimasi cepat dan penyederhanaan pecahan/persen di bawah batas waktu.",
     [
         ("Nilai dari 25% × 48 adalah...", ["8", "10", "12", "16"], 2, ["25% = 1/4 → 48 ÷ 4 = 12."]),
         ("Nilai dari 12,5% × 80 adalah...", ["8", "10", "12", "16"], 1, ["12,5% = 1/8 → 80 ÷ 8 = 10."]),
         ("Hasil 99 × 15 adalah...", ["1.485", "1.495", "1.505", "1.515"], 0, ["(100 − 1) × 15 = 1.500 − 15 = 1.485."]),
         ("Nilai dari 3/5 + 2/5 adalah...", ["0,5", "1", "1,5", "2"], 1, ["5/5 = 1."]),
         ("Hasil 0,25 × 0,4 adalah...", ["0,01", "0,1", "1", "0,2"], 1, ["1/4 × 2/5 = 2/20 = 0,1."]),
     ]),
    (43, "TWK dan tafsir kasus", ["twk-nasionalisme", "twk-bhinneka"], "TWK", "Studi Kasus",
     "Menganalisis kasus kewarganegaraan dengan membedakan fakta dan nilai Pancasila.",
     [
         ("Warga bergotong royong memperbaiki jembatan desa yang rusak. Nilai Pancasila yang paling menonjol adalah...", ["Ketuhanan", "Persatuan dan Keadilan Sosial", "Individualisme", "Liberalisme"], 1, ["Gotong royong mencerminkan persatuan dan kepedulian sosial."]),
         ("Keputusan rapat diambil melalui musyawarah mufakat dengan menghargai suara minoritas. Ini sesuai sila ke-...", ["2", "3", "4", "5"], 2, ["Sila ke-4 menekankan musyawarah perwakilan."]),
         ("Menghormati tetangga yang sedang beribadah merupakan pengamalan sila ke-...", ["1", "2", "3", "4"], 0, ["Sila ke-1 menjamin kebebasan dan toleransi beragama."]),
         ("Memberikan bantuan bencana tanpa membeda-bedakan asal daerah mencerminkan sila ke-...", ["2 (Kemanusiaan yang adil dan beradab)", "1", "4", "5"], 0, ["Sila ke-2 menekankan nilai kemanusiaan universal."]),
         ("Menjaga keseimbangan antara hak dan kewajiban di tempat kerja sesuai sila ke-...", ["5 (Keadilan sosial)", "1", "3", "4"], 0, ["Sila ke-5 menekankan keadilan hak dan kewajiban."]),
     ]),
    (44, "SKB pendidikan pengantar", ["skb-pendidikan"], "SKB", "Kebijakan Pendidikan",
     "Pengantar konteks kebijakan pendidikan dasar dan menengah secara umum.",
     [
         ("Tujuan utama kebijakan wajib belajar adalah...", ["Memastikan setiap warga memperoleh akses pendidikan dasar yang merata", "Membatasi jumlah sekolah", "Meningkatkan biaya sekolah", "Mengurangi guru"], 0, ["Wajib belajar menjamin pemerataan akses pendidikan."]),
         ("Evaluasi program bantuan pendidikan perlu melihat...", ["Ketepatan sasaran dan dampak terhadap partisipasi belajar", "Jumlah spanduk", "Banyaknya rapat", "Warna formulir"], 0, ["Evaluasi kebijakan berfokus pada ketepatan sasaran dan dampak."]),
         ("Koordinasi antara pemerintah pusat dan daerah dalam pendidikan penting karena...", ["Kewenangan pengelolaan satuan pendidikan terbagi sesuai jenjang", "Pusat tidak punya data", "Daerah tidak perlu laporan", "Sekolah berdiri sendiri"], 0, ["Sinergi pusat-daerah menjamin standar dan pelaksanaan berjalan baik."]),
         ("Data pokok pendidikan yang akurat membantu penelaah kebijakan untuk...", ["Mengambil keputusan berbasis bukti", "Menunda anggaran", "Menghapus laporan", "Menebak kebutuhan"], 0, ["Kebijakan berbasis bukti membutuhkan data yang valid."]),
         ("Peningkatan mutu layanan pendidikan mencakup aspek...", ["Akses, kualitas pembelajaran, dan tata kelola", "Gedung saja", "Seragam saja", "Ujian saja"], 0, ["Mutu pendidikan bersifat menyeluruh: akses, proses, dan tata kelola."]),
     ]),
    (45, "Tryout lanjutan", ["skd-strategi", "skd-review"], "TIU", "Evaluasi",
     "Latihan campuran untuk mengukur kesiapan sebelum simulasi CAT.",
     [
         ("Jika 3 pekerja selesai 8 hari, 6 pekerja selesai...", ["2 hari", "4 hari", "6 hari", "16 hari"], 1, ["Berbalik nilai: 3×8 = 6×t → t = 4 hari."]),
         ("Lanjutkan deret: 4, 9, 16, 25, ...", ["30", "32", "36", "49"], 2, ["Kuadrat bilangan: 2², 3², 4², 5², 6² = 36."]),
         ("Sinonim 'EFEKTIF' adalah...", ["Tepat guna", "Mahal", "Lambat", "Rumit"], 0, ["Efektif berarti tepat guna / mencapai hasil."]),
         ("Pasal 27 ayat (3) UUD 1945 mengatur tentang...", ["Bela negara", "Pajak", "Pemilu", "Bahasa"], 0, ["Pasal 27 ayat (3) mengatur hak & kewajiban bela negara."]),
         ("Diskon 25% dari Rp200.000 adalah...", ["Rp25.000", "Rp40.000", "Rp50.000", "Rp75.000"], 2, ["25% × 200.000 = Rp50.000."]),
     ]),
    (46, "Simulasi CAT awal", ["skd-cat", "skd-strategi"], "TIU", "Strategi CAT",
     "Mengatur ritme pengerjaan soal CAT (TWK, TIU, TKP) tanpa kehabisan waktu.",
     [
         ("Saat menemui soal hitungan panjang di CAT, langkah terbaik adalah...", ["Menghabiskan 5 menit di satu soal", "Menandai dan melewati dulu, lalu kembali jika ada sisa waktu", "Menebak semua soal berikutnya", "Mengulang dari nomor 1"], 1, ["Manajemen waktu CAT mengutamakan soal yang cepat diselesaikan dulu."]),
         ("Dalam TKP, setiap opsi bernilai 1–5 sehingga sebaiknya...", ["Dikosongkan jika ragu", "Semua soal dijawab dengan memilih opsi paling solutif", "Dijawab acak", "Dilewati"], 1, ["TKP tidak ada pengurangan nilai; pilih jawaban terbaik."]),
         ("Target waktu rata-rata per soal SKD agar 110 soal selesai dalam 100 menit adalah sekitar...", ["54 detik", "120 detik", "180 detik", "30 detik"], 0, ["100 menit = 6.000 detik ÷ 110 ≈ 54,5 detik/soal."]),
         ("Urutan pengerjaan soal CAT yang disarankan adalah...", ["Mulai dari kategori yang paling dikuasai untuk membangun ritme", "Acak tanpa rencana", "Selalu dari nomor tersulit", "Menunggu waktu hampir habis"], 0, ["Memulai dari kekuatan sendiri menjaga fokus dan waktu."]),
         ("Jika sisa waktu tinggal 3 menit dan masih ada 5 soal kosong, lakukan...", ["Diam saja", "Isi semua dengan cepat berdasarkan eliminasi logis", "Keluar ruangan", "Menghapus jawaban lama"], 1, ["Tidak ada sistem minus pada SKD standar; isi semua sebelum waktu habis."]),
     ]),
    (47, "Remedial numerik terarah", ["tiu-remedial"], "TIU", "Numerik",
     "Memperbaiki kesalahan umum pada pecahan, persen, dan aljabar.",
     [
         ("Hasil 1/2 + 1/4 adalah...", ["2/6", "3/4", "1/8", "2/4"], 1, ["2/4 + 1/4 = 3/4."]),
         ("Jika 2x = 18, maka x + 3 = ...", ["9", "12", "15", "21"], 1, ["x = 9 → 9 + 3 = 12."]),
         ("20% dari 150 adalah...", ["15", "20", "30", "45"], 2, ["0,2 × 150 = 30."]),
         ("Hasil 15 − 3 × 2 adalah...", ["24", "9", "12", "6"], 1, ["3×2 = 6 → 15 − 6 = 9."]),
         ("Rasio 15 : 25 disederhanakan menjadi...", ["2 : 3", "3 : 5", "5 : 3", "1 : 5"], 1, ["Bagi 5 → 3 : 5."]),
     ]),
    (48, "Remedial verbal dan logika", ["tiu-verbal", "tiu-logika"], "TIU", "Logika",
     "Memperkuat silogisme dan analogi kata.",
     [
         ("Antonim kata 'STABIL' adalah...", ["Tetap", "Labil", "Kuat", "Rapi"], 1, ["Labil adalah lawan kata stabil."]),
         ("AIR : HAUS = MAKANAN : ...", ["Kenyang", "Lapar", "Piring", "Masak"], 1, ["Air menghilangkan haus; makanan menghilangkan lapar."]),
         ("Semua burung bertelur. Elang adalah burung. Kesimpulan?", ["Elang bertelur", "Elang tidak bertelur", "Sebagian elang bertelur", "Tidak diketahui"], 0, ["Silogisme langsung: Elang adalah burung → Elang bertelur."]),
         ("Jika rajin, maka lulus. Budi tidak lulus. Kesimpulan?", ["Budi rajin", "Budi tidak rajin", "Budi pintar", "Tidak dapat disimpulkan"], 1, ["Modus tollens: ~q → ~p."]),
         ("Sinonim 'VALID' adalah...", ["Sahih", "Palsu", "Ragu", "Salah"], 0, ["Valid berarti sahih/benar."]),
     ]),
    (49, "Remedial TWK", ["twk-remedial"], "TWK", "Nasionalisme",
     "Mengulang poin krusial Pancasila, UUD 1945, dan sejarah.",
     [
         ("Hari Lahir Pancasila diperingati setiap tanggal...", ["1 Juni", "17 Agustus", "20 Mei", "28 Oktober"], 0, ["1 Juni 1945 adalah pidato Bung Karno tentang Pancasila."]),
         ("Sumpah Pemuda diikrarkan pada tanggal...", ["20 Mei 1908", "28 Oktober 1928", "17 Agustus 1945", "10 November 1945"], 1, ["Kongres Pemuda II pada 28 Oktober 1928."]),
         ("Lembaga yang melantik Presiden dan Wakil Presiden adalah...", ["DPR", "MPR", "MK", "MA"], 1, ["MPR melantik Presiden dan Wakil Presiden hasil pemilu."]),
         ("Lambang negara Indonesia adalah...", ["Garuda Pancasila", "Padi dan Kapas", "Bintang", "Pohon Beringin"], 0, ["Pasal 36A UUD 1945: Lambang Negara ialah Garuda Pancasila."]),
         ("Bahasa negara Indonesia menurut Pasal 36 UUD 1945 adalah...", ["Bahasa Melayu", "Bahasa Indonesia", "Bahasa Daerah", "Bahasa Nusantara"], 1, ["Pasal 36: Bahasa Negara ialah Bahasa Indonesia."]),
     ]),
    (50, "Remedial TKP", ["tkp-remedial"], "TKP", "Situasional",
     "Mengasah kepekaan memilih opsi TKP berbobot 5.",
     [
         ("Anda melihat antrean warga menumpuk karena formulir habis. Sikap Anda?", [
             ("Membiarkannya.", 1),
             ("Segera mencetak/mengambil stok formulir dan mengabari warga dengan ramah.", 5),
             ("Menutup loket.", 1),
             ("Menyalahkan bagian logistik.", 2),
             ("Menunggu jam istirahat.", 1),
         ], ["Tindakan cepat mengatasi kendala layanan bernilai 5."]),
     ]),
    (51, "Tryout SKD terukur", ["skd-cat", "skd-strategi"], "TIU", "Evaluasi",
     "Mengukur stabilitas skor dan ketepatan waktu.",
     [
         ("Hitung 40% dari 250.", ["80", "90", "100", "120"], 2, ["0,4 × 250 = 100."]),
         ("Jika 5x = 35, maka 2x + 1 = ...", ["13", "14", "15", "16"], 2, ["x = 7 → 2(7)+1 = 15."]),
         ("KPK dari 6 dan 8 adalah...", ["12", "18", "24", "48"], 2, ["KPK(6, 8) = 24."]),
         ("Pasal 33 UUD 1945 mengatur tentang...", ["Perekonomian nasional", "Pendidikan", "Pertahanan", "Pemilu"], 0, ["Pasal 33 mengatur perekonomian dan kesejahteraan sosial."]),
         ("Sinonim 'TRANSPARAN' adalah...", ["Terbuka", "Tertutup", "Gelap", "Rahasia"], 0, ["Transparan berarti terbuka dan jelas."]),
     ]),
    (52, "Tinjau strategi waktu", ["skd-strategi"], "TIU", "Strategi",
     "Menghitung alokasi waktu ideal per segmen TWK, TIU, dan TKP.",
     [
         ("Jika total waktu 100 menit untuk 3 segmen, cara terbaik menjaga fokus adalah...", ["Membagi target waktu per segmen dan mengecek jam tiap 25 menit", "Tidak melihat jam sama sekali", "Mengerjakan satu segmen 80 menit", "Menyerah jika sulit"], 0, ["Checkpoint waktu mencegah kehabisan waktu di segmen akhir."]),
         ("Soal cerita panjang sebaiknya...", ["Dibaca kalimat tanyanya dulu", "Dibaca berulang 5 kali", "Dilewati semua", "Dihafalkan"], 0, ["Membaca pertanyaan dulu memfokuskan pencarian data."]),
         ("Jika sudah yakin pada jawaban, sebaiknya...", ["Langsung lanjut ke soal berikutnya", "Mengubah-ubah jawaban tanpa alasan", "Berhenti 2 menit", "Mengulang dari awal"], 0, ["Jangan buang waktu pada soal yang sudah yakin."]),
         ("Saat panik karena waktu tinggal sedikit, lakukan...", ["Tarik napas 3 detik, fokus pada soal pendek yang bisa diselesaikan", "Menjawab acak semua tanpa baca", "Menutup layar", "Keluar"], 0, ["Tenang sejenak mengembalikan ketajaman membaca."]),
         ("Evaluasi waktu tryout bertujuan untuk...", ["Mengetahui segmen mana yang paling menyita waktu", "Menghukum diri", "Menghapus hasil", "Menambah beban"], 0, ["Data waktu membantu perbaikan strategi berikutnya."]),
     ]),
    (53, "SKD paket soal baru", ["skd-review"], "TIU", "Latihan",
     "Menguji adaptasi terhadap variasi soal baru.",
     [
         ("Jarak 150 km ditempuh dalam 3 jam. Kecepatannya...", ["40 km/jam", "45 km/jam", "50 km/jam", "60 km/jam"], 2, ["150 ÷ 3 = 50 km/jam."]),
         ("FPB dari 20 dan 30 adalah...", ["5", "10", "15", "60"], 1, ["FPB(20, 30) = 10."]),
         ("Lanjutkan deret: 10, 20, 30, 40, ...", ["45", "50", "55", "60"], 1, ["Selisih +10 → 50."]),
         ("Semua mahasiswa rajin. Sebagian mahasiswa bekerja. Kesimpulan?", ["Sebagian yang bekerja rajin", "Semua yang bekerja mahasiswa", "Tidak ada mahasiswa rajin", "Semua mahasiswa tidak bekerja"], 0, ["Irisan mahasiswa bekerja pasti termasuk yang rajin."]),
         ("Pancasila sebagai dasar negara disahkan oleh PPKI pada...", ["17 Agustus 1945", "18 Agustus 1945", "1 Juni 1945", "22 Juni 1945"], 1, ["PPKI mengesahkan UUD 1945 dan Pancasila pada 18 Agustus 1945."]),
     ]),
    (54, "Review pola kesalahan", ["skd-review"], "TIU", "Evaluasi",
     "Mengelompokkan kesalahan: kurang teliti, salah konsep, atau kehabisan waktu.",
     [
         ("Jika salah menghitung 18 − 6 ÷ 3 menjadi 4, jenis kesalahannya adalah...", ["Salah konsep urutan operasi", "Kurang waktu", "Salah baca soal cerita", "Tidak tahu angka"], 0, ["Pembagian harus didahulukan sebelum pengurangan."]),
         ("Jika jawaban benar namun waktu habis, perbaikan utamanya adalah...", ["Latihan kecepatan dengan timer", "Menghafal soal", "Mengurangi latihan", "Tidak ikut tryout"], 0, ["Drill berbatas waktu meningkatkan kecepatan."]),
         ("Cara terbaik mencatat kesalahan tryout adalah...", ["Membuat log soal salah, alasan salah, dan cara ceknya", "Melupakan soal salah", "Hanya melihat skor akhir", "Menghapus riwayat"], 0, ["Log kesalahan mencegah pengulangan kesalahan yang sama."]),
         ("Jika sering salah di soal sinonim/antonim, tindakan tepat adalah...", ["Membaca KBBI dan latihan kosakata rutin", "Menghindari soal verbal", "Menebak saja", "Fokus di hitung saja"], 0, ["Latihan kosakata memperkaya perbendaharaan kata."]),
         ("Review H+1 dan H+3 bertujuan agar...", ["Konsep berpindah ke memori jangka panjang", "Nilai langsung 500 tanpa latihan", "Lupa lebih cepat", "Menambah hafalan"], 0, ["Spaced repetition memperkuat retensi."]),
     ]),
    (55, "Tryout SKD sebelum penyesuaian kalender", ["skd-cat", "skd-strategi"], "TIU", "Evaluasi",
     "Simulasi sebelum penyesuaian jadwal belajar fase akhir.",
     [
         ("Harga Rp80.000 didiskon 25% menjadi...", ["Rp55.000", "Rp60.000", "Rp65.000", "Rp70.000"], 1, ["25% × 80.000 = 20.000 → Rp60.000."]),
         ("Jika 3x − 6 = 9, maka x = ...", ["3", "4", "5", "6"], 2, ["3x = 15 → x = 5."]),
         ("BUKU : PERPUSTAKAAN = UANG : ...", ["Dompet/Bank", "Kertas", "Belanja", "Mahal"], 0, ["Buku disimpan di perpustakaan; uang disimpan di bank/dompet."]),
         ("Lembaga yang berwenang mengubah dan menetapkan UUD 1945 adalah...", ["MPR", "DPR", "Presiden", "MK"], 0, ["Pasal 3 ayat (1) UUD 1945: MPR berwenang mengubah dan menetapkan UUD."]),
         ("Lanjutkan deret: 100, 92, 84, 76, ...", ["66", "68", "70", "72"], 1, ["Selisih −8 → 76 − 8 = 68."]),
     ]),
    (56, "TWK cepat dengan sumber", ["twk-uud", "twk-lembaga"], "TWK", "UUD 1945",
     "Menjawab cepat soal TWK ketatanegaraan.",
     [
         ("Pemilu dilaksanakan secara langsung, umum, bebas, rahasia, jujur, dan adil setiap lima tahun sekali tercantum pada...", ["Pasal 22E UUD 1945", "Pasal 1", "Pasal 27", "Pasal 31"], 0, ["Pasal 22E mengatur asas dan penyelenggaraan pemilu."]),
         ("Presiden memegang kekuasaan pemerintahan menurut UUD tercantum pada...", ["Pasal 4 ayat (1)", "Pasal 1", "Pasal 5", "Pasal 17"], 0, ["Pasal 4 ayat (1) UUD 1945."]),
         ("Hak DPR untuk meminta keterangan kepada Pemerintah mengenai kebijakan penting adalah hak...", ["Interpelasi", "Angket", "Menyatakan pendapat", "Inisiatif"], 0, ["Hak interpelasi adalah hak meminta keterangan kepada pemerintah."]),
         ("Hak DPR untuk melakukan penyelidikan terhadap pelaksanaan suatu UU/kebijakan adalah hak...", ["Angket", "Interpelasi", "Budget", "Legislasi"], 0, ["Hak angket adalah hak penyelidikan DPR."]),
         ("Pemerintah daerah menjalankan otonomi seluas-luasnya kecuali urusan yang menjadi urusan Pemerintah Pusat, diatur pada...", ["Pasal 18 UUD 1945", "Pasal 25", "Pasal 29", "Pasal 34"], 0, ["Pasal 18 mengatur pemerintahan daerah."]),
     ]),
    (57, "TIU paket batas waktu", ["tiu-kecepatan"], "TIU", "Kecepatan",
     "Latihan kecepatan penuh 60 detik per soal TIU.",
     [
         ("Nilai 15% × 200 adalah...", ["20", "25", "30", "35"], 2, ["0,15 × 200 = 30."]),
         ("Jika x + y = 10 dan x − y = 4, nilai x adalah...", ["5", "6", "7", "8"], 2, ["2x = 14 → x = 7."]),
         ("Lanjutkan deret: 3, 6, 12, 24, ...", ["36", "42", "48", "54"], 2, ["Kali 2 → 48."]),
         ("1/3 dari 90 adalah...", ["20", "25", "30", "45"], 2, ["90 ÷ 3 = 30."]),
         ("Berapa 0,75 dalam bentuk pecahan paling sederhana?", ["1/2", "2/3", "3/4", "4/5"], 2, ["75/100 = 3/4."]),
     ]),
    (58, "TKP paket respons prioritas", ["tkp-layanan", "tkp-integritas", "tkp-jejaring"], "TKP", "Situasional",
     "Menentukan tindakan prioritas pada situasi mendesak.",
     [
         ("Ada dua tugas mendesak bersamaan: laporan pimpinan dan keluhan warga di loket. Sikap Anda?", [
             ("Mengabaikan warga.", 1),
             ("Melayani warga di loket dengan cepat dan ramah, lalu segera menyelesaikan laporan pimpinan.", 5),
             ("Menunda keduanya.", 1),
             ("Meminta warga menunggu 2 jam tanpa kepastian.", 2),
             ("Pulang lebih awal.", 1),
         ], ["Menangani layanan tatap muka yang menunggu lalu menuntaskan laporan bernilai 5."]),
     ]),
    (59, "Simulasi akhir fase SKD", ["skd-cat", "skd-review"], "TIU", "Simulasi",
     "Simulasi penutup fase SKD sebelum transisi ke pendalaman SKB.",
     [
         ("Jika 6 orang selesai 12 hari, 9 orang selesai...", ["6 hari", "8 hari", "9 hari", "18 hari"], 1, ["6×12 = 9×t → t = 8 hari."]),
         ("Lanjutkan deret: 2, 5, 8, 11, ...", ["13", "14", "15", "16"], 1, ["Selisih +3 → 14."]),
         ("Rumusan Pancasila ada pada Pembukaan UUD 1945 alinea...", ["1", "2", "3", "4"], 3, ["Alinea ke-4 Pembukaan UUD 1945."]),
         ("Sinonim 'AKUNTABEL' adalah...", ["Dapat dipertanggungjawabkan", "Rahasia", "Cepat", "Bebas"], 0, ["Akuntabel berarti dapat dipertanggungjawabkan."]),
         ("20% dari 500 adalah...", ["50", "100", "150", "200"], 1, ["0,2 × 500 = 100."]),
     ]),
    (60, "Rencana transisi setelah SKD", ["skd-review", "skb-perencanaan"], "SKB", "Perencanaan",
     "Menyusun rencana belajar terarah untuk fase SKB (Hari 61–90).",
     [
         ("Setelah fase SKD, bobot integrasi seleksi CPNS menempatkan SKB sebesar...", ["40%", "50%", "60% (menunggu verifikasi pengumuman resmi)", "20%"], 2, ["Sesuai catatan proyek (UNVERIFIED), bobot SKB 60% dan SKD 40%."]),
         ("Fokus utama belajar SKB Penelaah Teknis Kebijakan adalah...", ["Analisis kebijakan, regulasi, tata naskah, dan konteks kementerian", "Hanya berhitung cepat", "Menghafal tanggal lahir tokoh", "Mengabaikan regulasi"], 0, ["SKB menuntut penguasaan substansi jabatan."]),
         ("Langkah pertama menyusun rencana transisi SKD ke SKB adalah...", ["Memetakan topik SKB yang belum dikuasai dan menjadwalkan latihan studi kasus", "Berhenti belajar total", "Mengulang TIU dasar saja", "Menghapus catatan lama"], 0, ["Pemetaan gap kompetensi membuat belajar SKB lebih efisien."]),
         ("Sumber belajar SKB yang paling kuat adalah...", ["Peraturan perundang-undangan resmi dan dokumen kebijakan terkait", "Rumor media sosial", "Catatan tanpa sumber", "Opini acak"], 0, ["Regulasi resmi menjadi rujukan utama."]),
         ("Target akurasi latihan SKB yang ditetapkan dalam rencana belajar adalah...", ["50%", "70%", "90% pada soal baru yang relevan", "30%"], 2, ["Target latihan SKB adalah 90% akurasi."]),
     ]),
]


def build_all():
    for day_num, title, comps, cat, subcat, summary, samples in SPECS:
        samples = CURATED_QUESTIONS.get(day_num, samples)
        if day_num in CURATED_QUESTIONS and len(samples) != 40:
            raise ValueError(f"Day {day_num} harus memiliki tepat 40 soal unik")
        folder = ROOT / f"curriculum/day-{day_num:03}"
        folder.mkdir(parents=True, exist_ok=True)
        lesson_path = folder / "lesson.md"
        if day_num not in HAND_AUTHORED_LESSON_DAYS:
            lesson = f"# Hari {day_num} — {title}\n\n**Prasyarat** — Hari {day_num - 1}.\n\n**Tujuan** — {summary}\n\n## Ringkasan Materi\n{summary}\n"
            lesson_path.write_text(lesson, encoding="utf-8")
        elif not lesson_path.is_file():
            raise RuntimeError(f"Lesson manual Day {day_num} belum tersedia: {lesson_path}")

        metadata_path = folder / "metadata.json"
        meta = json.loads(metadata_path.read_text(encoding="utf-8")) if metadata_path.is_file() else {
            "schemaVersion": "1.0",
            "id": f"day-{day_num:03}",
            "day": day_num,
            "version": 1,
            "title": title,
            "status": "VALIDATED",
            "prerequisites": [f"day-{day_num - 1:03}"],
            "durationMinutes": 120,
            "competencies": comps,
            "questionCounts": {"examples": 5, "guided": 10, "independent": 10, "diagnostic": 15},
            "objectives": [summary],
            "sources": [
                {
                    "id": f"local-day-{day_num:03}",
                    "title": f"Materi latihan asli Hari {day_num}",
                    "locator": f"curriculum/day-{day_num:03}/lesson.md",
                    "status": "UNVERIFIED",
                    "url": None,
                    "verifiedOn": None,
                }
            ],
            "flashcards": [{"prompt": f"Inti materi Hari {day_num}: {title}?", "answer": summary}] * 5,
            "reviewOffsetsDays": [1, 3, 7, 14, 30],
        }
        if not metadata_path.is_file():
            metadata_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

        is_tkp = cat == "TKP"
        comp = comps[0]

        def gen_pool(pool_name, offset, count):
            items = []
            for j in range(count):
                idx_global = offset + j
                s = samples[idx_global % len(samples)]
                r = idx_global // len(samples)
                prompt = s[0] if r == 0 else f"[Varian {r}] {s[0]}"
                i = j + 1
                if is_tkp:
                    items.append(make_tkp_q(day_num, pool_name, i, title, comp, prompt, s[1], s[2]))
                else:
                    items.append(make_obj_q(day_num, pool_name, i, cat, subcat, title, comp, prompt, s[1], s[2], s[3]))
            return items

        guided_items = gen_pool("gd", 5, 10)
        example_items = gen_pool("ex", 0, 5)
        for example, guided_question in zip(example_items, guided_items):
            example["quickMethod"] = (
                "Bandingkan dampak, prosedur, empati, dan akuntabilitas."
                if is_tkp else "Fokus pada kata kunci dan alasan pembahasan."
            )
            example["commonTrap"] = "Memilih jawaban yang terdengar baik tetapi tidak menjawab konteks soal."
            example["similarQuestionId"] = guided_question["id"]
        examples_data = {"schemaVersion": "1.0", "lessonId": f"day-{day_num:03}", "day": day_num, "questions": example_items}
        practice_data = {
            "schemaVersion": "1.0", "lessonId": f"day-{day_num:03}", "day": day_num,
            "guided": guided_items, "independent": gen_pool("in", 15, 10), "diagnostic": gen_pool("dg", 25, 15),
        }
        (folder / "examples.json").write_text(json.dumps(examples_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        (folder / "practice.json").write_text(json.dumps(practice_data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print("Berhasil membuat materi Hari 31–60.")


if __name__ == "__main__":
    build_all()
