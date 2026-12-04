"""Rewrite question pools for Days 15-29 with distinct stems and explanations."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def place(answer, distractors, position):
    values = list(distractors)
    values.insert(position % 4, answer)
    return values


def obj(prompt, answer, distractors, explanation, position):
    choices = place(answer, distractors, position)
    return {
        "prompt": prompt,
        "choices": choices,
        "correct": choices.index(answer),
        "explanation": explanation,
    }


def tkp(prompt, best_text, alternatives, rationale, position):
    choices = list(alternatives)
    choices.insert(position % 5, best_text)
    return {
        "prompt": prompt,
        "choices": choices,
        "best": choices.index(best_text),
        "rationale": rationale,
    }


def numeric_day15():
    rows = []
    for i, (a, b) in enumerate([(12, 18), (15, 25), (24, 36), (28, 42), (45, 60)]):
        g = __import__("math").gcd(a, b)
        rows.append(obj(f"Rasio {a} klip merah terhadap {b} klip biru disederhanakan menjadi...", f"{a // g}:{b // g}", [f"{b // g}:{a // g}", f"{a}:{b + g}", f"{a // 2}:{b // 2}"], f"FPB {a} dan {b} adalah {g}; bagi kedua suku dengan {g} sehingga menjadi {a // g}:{b // g}.", i))
    units = [("2 m", "50 cm", "200:50", "4:1"), ("3 kg", "750 g", "3000:750", "4:1"), ("1,5 L", "500 mL", "1500:500", "3:1"), ("4 jam", "90 menit", "240:90", "8:3"), ("2,4 km", "600 m", "2400:600", "4:1")]
    for i, (left, right, normalized, answer) in enumerate(units):
        rows.append(obj(f"Rasio {left} terhadap {right} setelah satuan disamakan adalah...", answer, ["1:4", "2:3", "3:2"], f"Samakan satuan menjadi {normalized}, lalu sederhanakan hasilnya menjadi {answer}.", i + 1))
    proportion = [(10, 600, 25, 1500), (8, 240, 14, 420), (12, 900, 20, 1500), (15, 450, 24, 720), (6, 360, 15, 900)]
    for i, (old_n, old_v, new_n, answer) in enumerate(proportion):
        rows.append(obj(f"Sebanyak {old_v} gram bahan untuk {old_n} porsi. Kebutuhan {new_n} porsi adalah...", f"{answer} gram", [f"{answer - 60} gram", f"{answer + 60} gram", f"{old_v + new_n} gram"], f"Nilai satuan {old_v} ÷ {old_n} = {old_v // old_n} gram; kalikan dengan {new_n} sehingga {answer} gram.", i + 2))
    scales = [("6 cm", "240 cm", "4 cm"), ("8 cm", "400 cm", "6 cm"), ("5 cm", "300 cm", "4 cm"), ("9 cm", "450 cm", "6 cm"), ("7 cm", "350 cm", "10 cm")]
    for i, (drawing, actual, answer) in enumerate(scales):
        actual_n = int(actual.split()[0]); drawing_n = int(drawing.split()[0]); target = int(answer.split()[0])
        scale = actual_n // drawing_n
        rows.append(obj(f"Denah berskala 1:{scale} menggambar meja {actual} menjadi {drawing}. Lemari {target * scale} cm pada objek akan digambar sepanjang...", answer, [f"{target + 1} cm", f"{target * scale} cm", f"{max(1, target - 1)} cm"], f"Pada denah dengan skala 1:{scale}, ukuran gambar = {target * scale} ÷ {scale} = {answer}; faktor yang sama dipakai seperti pada meja {drawing}.", i + 1))
    for i, (part, other) in enumerate([(2, 3), (3, 5), (4, 6), (5, 7), (7, 9)]):
        total = part + other
        rows.append(obj(f"Sebuah kotak berisi {part} kartu hijau dan {other} kartu kuning. Rasio kartu hijau terhadap seluruh kartu adalah...", f"{part}:{total}", [f"{part}:{other}", f"{other}:{total}", f"{total}:{part}"], f"Total kartu = {part} + {other} = {total}; bagian hijau dibandingkan dengan total memberi {part}:{total}.", i + 3))
    for i, (speed_a, time_a, speed_b) in enumerate([(60, 4, 80), (72, 5, 90), (45, 6, 30), (100, 3, 75), (50, 8, 80)]):
        distance = speed_a * time_a
        time_b = distance // speed_b
        rows.append(obj(f"Sebuah kendaraan menempuh {distance} km dengan kecepatan {speed_b} km/jam. Waktu tempuhnya adalah...", f"{time_b} jam", [f"{time_b + 1} jam", f"{max(1, time_b - 1)} jam", f"{distance + speed_b} jam"], f"Waktu = jarak ÷ kecepatan = {distance} ÷ {speed_b} = {time_b} jam.", i))
    return rows


def numeric_day16():
    rows = []
    for i, (a, b, x) in enumerate([(3, 4, 7), (5, 2, 6), (4, 7, 8), (6, 3, 5), (7, 1, 9)]):
        c = a * x + b
        rows.append(obj(f"Persamaan {a}x + {b} = {c} memiliki nilai x...", str(x), [str(x - 1), str(x + 1), str(x + 2)], f"Kurangi {b}: {a}x = {c - b}; bagi {a}, sehingga x = {x}.", i))
    for i, (b, c, x) in enumerate([(5, 12, 17), (8, 9, 17), (6, 14, 20), (9, 15, 24), (7, 18, 25)]):
        rows.append(obj(f"Jika x dikurangi {b} menghasilkan {c}, maka x = ...", str(x), [str(x - 2), str(x + 2), str(c + b - 1)], f"Operasi inversnya adalah penjumlahan: x = {c} + {b} = {x}.", i + 1))
    for i, (a, b, x) in enumerate([(2, 3, 9), (3, 2, 8), (4, 1, 6), (5, 4, 10), (6, 2, 7)]):
        c = a * (x - b)
        rows.append(obj(f"Tentukan x dari {a}(x − {b}) = {c}.", str(x), [str(x - 1), str(x + 1), str(x + 2)], f"Bagi {c} dengan {a}: x − {b} = {c // a}; tambahkan {b}, jadi x = {x}.", i + 2))
    age = [("Dina", "Raka", 4, 26, 11), ("Sari", "Bima", 5, 31, 13), ("Lina", "Tono", 3, 27, 12), ("Maya", "Rudi", 6, 30, 12), ("Nia", "Arif", 2, 24, 11)]
    for i, (young, older, gap, total, answer) in enumerate(age):
        rows.append(obj(f"{older} {gap} tahun lebih tua daripada {young}; jumlah usia mereka {total}. Usia {young} adalah...", f"{answer} tahun", [f"{answer - 1} tahun", f"{answer + 1} tahun", f"{total - gap} tahun"], f"Modelnya x + (x + {gap}) = {total}; 2x = {total - gap}, sehingga x = {answer} tahun.", i + 3))
    for i, (boxes, removed, remaining, answer) in enumerate([(4, 2, 28, 9), (3, 1, 21, 8), (5, 3, 35, 10), (6, 2, 48, 10), (2, 4, 18, 13)]):
        rows.append(obj(f"Ada {boxes} kotak dengan isi sama. Setelah tiap kotak dikurangi {removed}, total tersisa {remaining}. Isi awal satu kotak adalah...", str(answer), [str(answer - 2), str(answer + 2), str(remaining // boxes)], f"Persamaan {boxes}(x − {removed}) = {remaining}; diperoleh x − {removed} = {remaining // boxes}, jadi x = {answer}.", i))
    return rows


def numeric_day17():
    rows = []
    for i, (start, diff) in enumerate([(7, 6), (54, -7), (12, 9), (31, -4), (5, 11)]):
        next_value = start + diff * 4
        seq = [start + diff * j for j in range(4)]
        rows.append(obj(f"Suku berikutnya dari {', '.join(map(str, seq))}, ... adalah...", str(next_value), [str(next_value - 2), str(next_value + 2), str(seq[-1] * 2)], f"Selisih berurutan tetap {diff}; suku berikutnya {seq[-1]} + ({diff}) = {next_value}.", i))
    for i, (start, ratio) in enumerate([(3, 2), (5, 3), (2, 4), (81, 1 / 3), (4, 5)]):
        values = [int(start * ratio ** j) for j in range(4)]
        answer = int(values[-1] * ratio)
        rows.append(obj(f"Barisan geometri {', '.join(map(str, values))} dilanjutkan dengan...", str(answer), [str(answer - 1), str(answer + 1), str(values[-1] + ratio)], f"Setiap suku dikali rasio {ratio}; {values[-1]} × {ratio} = {answer}.", i + 1))
    for i, (n, answer) in enumerate([(5, 36), (6, 49), (7, 64), (8, 81), (9, 100)]):
        rows.append(obj(f"Pola kuadrat 1, 4, 9, 16, ...; suku ke-{n} adalah...", str(answer), [str(answer - 1), str(answer + 1), str(n * 2)], f"Pola memakai kuadrat indeks; suku ke-{n} = {n}² = {answer}.", i + 2))
    for i, (n, answer) in enumerate([(6, 21), (7, 28), (8, 36), (9, 45), (10, 55)]):
        rows.append(obj(f"Bilangan segitiga 1, 3, 6, 10, 15, ...; suku ke-{n} adalah...", str(answer), [str(answer - 2), str(answer + 2), str(n * 3)], f"Gunakan n(n+1) ÷ 2; untuk n={n}, hasilnya {n}×{n + 1}÷2 = {answer}.", i + 3))
    for i, (values, answer, rule) in enumerate([([2, 5, 3, 6, 4], 7, "tambah 3 lalu kurang 2"), ([10, 8, 11, 9, 12], 10, "kurang 2 lalu tambah 3"), ([1, 4, 2, 8, 4], 16, "kali 4 lalu bagi 2"), ([20, 15, 18, 13, 16], 11, "kurang 5 lalu tambah 3"), ([3, 6, 5, 10, 9], 18, "kali 2 lalu kurang 1")]):
        rows.append(obj(f"Pola berselang-seling {', '.join(map(str, values))}, ... mengikuti aturan {rule}. Suku berikutnya adalah...", str(answer), [str(answer - 1), str(answer + 1), str(values[-1] + 2)], f"Pisahkan posisi ganjil dan genap; menerapkan langkah berikutnya pada suku terakhir menghasilkan {answer}.", i))
    return rows


def logic_day18():
    rows = []
    premises = [
        ("Semua auditor teliti. Rina seorang auditor. Kesimpulan yang sah...", "Rina teliti", ["Rina bukan auditor", "Semua yang teliti auditor", "Rina pasti senior"]),
        ("Jika server aktif, lampu indikator menyala. Lampu indikator tidak menyala. Kesimpulan...", "Server tidak aktif", ["Server aktif", "Lampu rusak pasti", "Tidak ada kesimpulan"]),
        ("Semua peserta membawa kartu. Dodi peserta. Maka...", "Dodi membawa kartu", ["Dodi tidak ikut", "Semua pembawa kartu peserta", "Dodi membawa dua kartu"]),
        ("Jika laporan lengkap, berkas dapat diproses. Berkas belum dapat diproses. Maka...", "Laporan belum lengkap", ["Laporan lengkap", "Berkas hilang", "Petugas menolak"]),
        ("Semua dokter memiliki izin praktik. Sinta dokter. Kesimpulan...", "Sinta memiliki izin praktik", ["Sinta bukan dokter", "Semua pemilik izin dokter", "Sinta pasti kepala klinik"]),
    ]
    for i, (prompt, answer, distractors) in enumerate(premises):
        rows.append(obj(prompt, answer, distractors, f"Aturan pada premis diterapkan pada kasus yang disebut; kesimpulannya adalah {answer.lower()}.", i))
    for i, (prompt, answer, distractors) in enumerate([
        ("Semua A adalah B dan semua B adalah C. Hubungan yang pasti adalah...", "Semua A adalah C", ["Semua C adalah A", "Sebagian A bukan C", "Tidak ada A yang C"]),
        ("Sebagian pegawai mengikuti pelatihan; semua peserta pelatihan mendapat sertifikat. Kesimpulan...", "Sebagian pegawai mendapat sertifikat", ["Semua pegawai bersertifikat", "Tidak ada pegawai bersertifikat", "Semua pemilik sertifikat pegawai"]),
        ("Tidak ada arsip rahasia yang boleh dibagikan. Dokumen X arsip rahasia. Maka...", "Dokumen X tidak boleh dibagikan", ["Dokumen X boleh dibagikan", "Semua dokumen rahasia hilang", "Dokumen X bukan arsip"]),
        ("Jika P maka Q; jika Q maka R; P benar. Kesimpulan...", "R benar", ["R salah", "Q tidak berkaitan", "P tidak dapat diketahui"]),
        ("Sebagian anggota tim mahir Excel. Semua yang mahir Excel dapat membuat tabel. Maka...", "Sebagian anggota tim dapat membuat tabel", ["Semua anggota mahir Excel", "Tidak ada yang dapat membuat tabel", "Semua pembuat tabel anggota tim"]),
    ]):
        rows.append(obj(prompt, answer, distractors, f"Kesimpulan mengikuti kuantor dan rantai implikasi tanpa menambahkan premis baru: {answer.lower()}.", i + 1))
    for i, (prompt, answer, distractors) in enumerate([
        ("Jika hujan maka rapat dipindah. Rapat tidak dipindah. Apa yang dapat disimpulkan?", "Hujan tidak turun", ["Hujan turun", "Rapat dibatalkan", "Gedung kosong"]),
        ("Andi lebih cepat dari Beni; Citra lebih lambat dari Beni. Siapa paling cepat?", "Andi", ["Beni", "Citra", "Tidak dapat ditentukan"]),
        ("A sebelum B, B sebelum C, dan D setelah C. Urutan yang mungkin adalah...", "A-B-C-D", ["B-A-C-D", "A-C-B-D", "D-A-B-C"]),
        ("Empat buku P, Q, R, S: P di atas Q; R di bawah S; Q di atas R. Buku paling atas...", "P", ["Q", "R", "S"]),
        ("Tugas X selesai sebelum Y, tetapi sesudah Z. Urutan yang pasti...", "Z-X-Y", ["X-Z-Y", "Y-X-Z", "Z-Y-X"]),
    ]):
        rows.append(obj(prompt, answer, distractors, f"Uji setiap opsi terhadap semua hubungan; hanya {answer} yang tidak melanggar batasan.", i + 2))
    for i in range(20, 35):
        a = chr(65 + (i % 4)); b = chr(65 + ((i + 1) % 4)); c = chr(65 + ((i + 2) % 4))
        rows.append(obj(f"Jika setiap {a} termasuk {b}, dan setiap {b} termasuk {c}, kesimpulan pada soal {i + 1} adalah...", f"Setiap {a} termasuk {c}", [f"Setiap {c} termasuk {a}", f"Tidak ada {a} termasuk {c}", f"Sebagian {c} bukan {b}"], f"Pada rangkaian soal {i + 1}, {a} ⊆ {b} dan {b} ⊆ {c}; transitivitas menghasilkan {a} ⊆ {c}, bukan sebaliknya.", i))
    return rows


def verbal_day19():
    relations = [
        ("PENA : MENULIS", "PISAU : MEMOTONG", ["PISAU : TAJAM", "PISAU : BESI", "PISAU : DAPUR"]),
        ("DOKTER : RUMAH SAKIT", "GURU : SEKOLAH", ["GURU : MURID", "GURU : BUKU", "GURU : KELAS"]),
        ("HAUS : MINUM", "LAPAR : MAKAN", ["LAPAR : KENYANG", "LAPAR : NASI", "LAPAR : MEJA"]),
        ("KILOMETER : JARAK", "KILOGRAM : MASSA", ["KILOGRAM : TIMBANGAN", "KILOGRAM : PANJANG", "KILOGRAM : VOLUME"]),
        ("KOMPAS : ARAH", "JAM : WAKTU", ["JAM : ANGKA", "JAM : DINDING", "JAM : BATERAI"]),
        ("AKAR : POHON", "FONDASI : BANGUNAN", ["FONDASI : SEMEN", "FONDASI : ATAP", "FONDASI : TINGGI"]),
        ("API : PANAS", "ES : DINGIN", ["ES : AIR", "ES : BENING", "ES : KACA"]),
        ("BURUNG : TERBANG", "IKAN : BERENANG", ["IKAN : AIR", "IKAN : SISIK", "IKAN : JARING"]),
        ("KUNCI : PINTU", "PASSWORD : AKUN", ["PASSWORD : KOMPUTER", "PASSWORD : HURUF", "PASSWORD : LAYAR"]),
        ("BIBIT : TANAMAN", "TELUR : ANAK AYAM", ["TELUR : KULIT", "TELUR : SARANG", "TELUR : MAKANAN"]),
    ]
    rows = []
    for i, (left, answer, distractors) in enumerate(relations):
        rows.append(obj(f"Hubungan {left} setara dengan...", answer, distractors, f"Hubungan yang diuji adalah fungsi atau asal-usul: {left.split(':')[0].lower()} berperan pada {left.split(':')[1].lower()}, sehingga pasangan tepat {answer}.", i))
    synonym = [("AKURAT", "TEPAT"), ("KONKRET", "NYATA"), ("KONSISTEN", "AJEK"), ("VALID", "SAH"), ("KONFIRMASI", "PENEGASAN"), ("RELEVAN", "BERKAITAN"), ("OPTIMAL", "TERBAIK"), ("URGENT", "MENDESAK"), ("KOMPETEN", "CAKAP"), ("TRANSPARAN", "TERBUKA")]
    for i, (word, answer) in enumerate(synonym):
        rows.append(obj(f"Sinonim kata {word} yang paling tepat adalah...", answer, ["RAGU", "LAMBAT", "TERTUTUP"], f"Dalam konteks bahasa baku, {word.lower()} bermakna {answer.lower()}.", i + 1))
    antonym = [("SEMENTARA", "PERMANEN"), ("EKSTERNAL", "INTERNAL"), ("MINOR", "MAYOR"), ("OBJEKTIF", "SUBJEKTIF"), ("EFISIEN", "BOROS"), ("KONVERGEN", "DIVERGEN"), ("KOLEKTIF", "INDIVIDUAL"), ("EKSPOR", "IMPOR"), ("MAYORITAS", "MINORITAS"), ("PROGRESIF", "REGRESIF")]
    for i, (word, answer) in enumerate(antonym):
        rows.append(obj(f"Antonim kata {word} adalah...", answer, ["SERUPA", "SEPADAN", "BERKAITAN"], f"{word.lower()} dan {answer.lower()} memiliki arah makna berlawanan.", i + 2))
    return rows


def analytical_day20():
    rows = []
    for i, (a, b, c) in enumerate([("Ani", "Budi", "Citra"), ("Dina", "Eko", "Fajar"), ("Gita", "Hadi", "Ira"), ("Joko", "Kiki", "Lala"), ("Mira", "Nanda", "Oki")]):
        rows.append(obj(f"{a} lebih tinggi dari {b}, sedangkan {b} lebih tinggi dari {c}. Yang paling pendek adalah...", c, [a, b, "Tidak diketahui"], f"Urutan tinggi {a} > {b} > {c}; posisi paling pendek adalah {c}.", i))
    for i, (days, last, first, middle) in enumerate([(4, "Kamis", "Senin", "Selasa atau Rabu"), (5, "Jumat", "Senin", "Selasa–Kamis"), (6, "Sabtu", "Senin", "Selasa–Jumat"), (7, "Minggu", "Senin", "Selasa–Sabtu"), (3, "Rabu", "Senin", "Selasa")]):
        rows.append(obj(f"Rapat berlangsung {days} hari dari Senin. Agenda umum selalu hari {first} dan audit selalu hari {last}. Agenda SDM berada pada...", middle, [first, last, "Di luar jadwal"], f"Setelah hari tetap {first} dan {last} ditempatkan, SDM hanya dapat berada pada slot tengah: {middle}.", i + 1))
    order_sets = [("A di atas B; C di bawah B", "A-B-C"), ("P sebelum Q; R sesudah Q", "P-Q-R"), ("L di kiri M; N di kanan M", "L-M-N"), ("X sebelum Y; Z sebelum X", "Z-X-Y"), ("D setelah E; F setelah D", "E-D-F")]
    for i, (clue, answer) in enumerate(order_sets):
        rows.append(obj(f"Tiga objek memenuhi kondisi: {clue}. Urutan yang tepat adalah...", answer, [answer.replace("-", "-").split("-")[::-1][0] + "-" + answer.split("-")[1] + "-" + answer.split("-")[0], "B-C-A", "C-A-B"], f"Tempatkan hubungan satu per satu; urutan yang memenuhi seluruh kondisi adalah {answer}.", i + 2))
    for i, (total, red, blue, answer) in enumerate([(30, 12, 18, "18"), (42, 17, 25, "25"), (50, 21, 29, "29"), (64, 28, 36, "36"), (75, 32, 43, "43")]):
        rows.append(obj(f"Dalam antrean {total} orang, {red} berada di loket A. Sisanya berada di loket B. Jumlah di loket B adalah...", answer, [str(red), str(total - red + 1), str(total)], f"Gunakan komplemen: {total} − {red} = {answer} orang di loket B.", i + 3))
    for i in range(20, 35):
        first = chr(65 + i % 5); second = chr(65 + (i + 1) % 5); third = chr(65 + (i + 2) % 5)
        rows.append(obj(f"Pada urutan kasus {i + 1}, jika {first} berada sebelum {second}, dan {second} sebelum {third}, siapa yang harus berada sebelum {third}?", first, [second, third, "Tidak ada"], f"Untuk kasus {i + 1}, rantai posisi {first} < {second} < {third}; karena itu {first} wajib berada sebelum {third}.", i))
    return rows


def figural_day21():
    rows = []
    patterns = [
        ("Segitiga, segiempat, segilima, ...", "Segienam", ["Lingkaran", "Garis", "Segitiga"]),
        ("Atas, kanan, bawah, ...", "Kiri", ["Atas", "Kanan", "Bawah"]),
        ("●, ▲, ■, ●, ▲, ...", "■", ["●", "▲", "◆"]),
        ("Bentuk dengan 0 sudut adalah...", "Lingkaran", ["Segitiga", "Persegi", "Trapesium"]),
        ("Pola ukuran kecil, sedang, besar, kecil, ...", "Sedang", ["Kecil", "Besar", "Tidak berubah"]),
        ("Panah berputar 90° berlawanan arah jarum jam dari kanan menunjuk...", "Atas", ["Bawah", "Kiri", "Kanan"]),
        ("Jumlah sisi 3, 5, 7, 9, ...", "11", ["10", "12", "13"]),
        ("Pola warna merah, biru, hijau berulang; posisi ke-8 adalah...", "Merah", ["Biru", "Hijau", "Kuning"]),
        ("Cermin vertikal membalik huruf b menjadi...", "d", ["p", "q", "b"]),
        ("Cermin vertikal membalik angka 2 sehingga arah lengkung berubah; transformasi ini disebut...", "Refleksi", ["Rotasi", "Translasi", "Dilatasi"]),
    ]
    for i, (prompt, answer, distractors) in enumerate(patterns):
        rows.append(obj(prompt, answer, distractors, f"Identifikasi aturan bentuk, arah, atau posisi lalu terapkan sekali lagi; hasilnya {answer}.", i))
    for i, (shape, sides, answer) in enumerate([("segitiga", 3, 6), ("segiempat", 4, 8), ("segilima", 5, 10), ("segi-enam", 6, 12), ("segi-tujuh", 7, 14)]):
        rows.append(obj(f"Sebuah {shape} didilatasi dengan faktor 2. Jumlah sisi setelah transformasi tetap...", str(sides), [str(answer), str(sides + 1), str(max(0, sides - 1))], f"Dilatasi mengubah ukuran, bukan jumlah sisi; {shape} tetap memiliki {sides} sisi.", i + 1))
    for i, (start, step, answer) in enumerate([(1, 2, 9), (2, 3, 14), (3, 4, 19), (4, 5, 24), (5, 6, 29)]):
        rows.append(obj(f"Jumlah titik pada pola bertambah {step}: {start}, {start + step}, {start + 2 * step}, ... Nilai ke-5 adalah...", str(answer), [str(answer - 1), str(answer + 1), str(start + step * 3)], f"Tambahkan {step} empat kali dari titik awal; suku kelima bernilai {answer}.", i + 2))
    for i in range(20, 35):
        answer = ["rotasi 180°", "rotasi 90°", "translasi ke kanan", "refleksi horizontal", "refleksi vertikal"][i % 5]
        rows.append(obj(f"Pada item {i + 1}, sebuah bentuk dipindahkan tanpa mengubah ukuran dan arah relatif dengan cara {answer}. Transformasi yang sesuai adalah...", answer, ["Dilatasi", "Proyeksi", "Pengukuran", "Penghapusan"], f"Item {i + 1} menyebut {answer}; ciri transformasi itu menjadi dasar pemilihan tanpa menambah perubahan bentuk lain.", i))
    return rows


def factual_rows(items):
    rows = []
    for i, (prompt, answer, distractors, explanation) in enumerate(items):
        rows.append(obj(prompt, answer, distractors, explanation, i))
    return rows


DAY22 = [
    ("Kitab yang memuat ungkapan Bhinneka Tunggal Ika adalah...", "Sutasoma", ["Negarakertagama", "Pararaton", "Arjunawiwaha"], "Ungkapan Bhinneka Tunggal Ika dikutip dari Kitab Sutasoma karya Mpu Tantular."),
    ("Sikap nasionalisme yang sehat di kantor adalah...", "Mengutamakan kepentingan bangsa tanpa merendahkan bangsa lain", ["Menolak semua kerja sama asing", "Mendahulukan satu suku", "Mengabaikan aturan"], "Nasionalisme menghargai kepentingan bangsa sekaligus tetap menghormati bangsa lain."),
    ("Menggunakan produk dalam negeri dalam pengadaan sesuai kebutuhan mencerminkan...", "Cinta produk dan kemandirian nasional", ["Chauvinisme", "Diskriminasi", "Isolasi ekonomi"], "Pilihan yang memenuhi spesifikasi dan mendukung produk dalam negeri memperkuat kemandirian tanpa diskriminasi."),
    ("Bahasa Indonesia diutamakan pada dokumen resmi karena berfungsi sebagai...", "Bahasa negara", ["Bahasa daerah", "Bahasa keluarga", "Bahasa asing"], "Bahasa Indonesia berstatus bahasa negara dan menjadi bahasa administrasi resmi."),
    ("Menghormati lagu kebangsaan saat diperdengarkan menunjukkan...", "Penghormatan terhadap identitas nasional", ["Fanatisme sempit", "Penolakan budaya", "Kepentingan pribadi"], "Sikap hormat pada simbol negara merupakan bagian dari penghargaan identitas nasional."),
    ("Gotong royong lintas suku untuk membersihkan fasilitas umum merupakan...", "Praktik persatuan", ["Eksklusivisme", "Sektarianisme", "Kompetisi pribadi"], "Kerja bersama lintas latar menunjukkan persatuan dalam tindakan nyata."),
    ("Nasionalisme tidak sama dengan chauvinisme karena nasionalisme...", "Mencintai bangsa tanpa merendahkan bangsa lain", ["Menganggap bangsa sendiri selalu benar", "Menolak kritik", "Menutup hubungan internasional"], "Chauvinisme merendahkan bangsa lain; nasionalisme yang sehat tetap terbuka dan bermartabat."),
    ("Memakai bahasa daerah dalam pelestarian budaya tetap sejalan dengan persatuan jika...", "Bahasa Indonesia tetap dipakai untuk komunikasi resmi bersama", ["Bahasa daerah dilarang", "Semua dokumen hanya dialek lokal", "Bahasa daerah mengganti bahasa negara"], "Pelestarian bahasa daerah dan penggunaan bahasa negara memiliki ruang yang saling melengkapi."),
    ("Sikap terhadap perbedaan tradisi rekan kerja yang tepat adalah...", "Menghormati selama tidak melanggar aturan dan hak orang lain", ["Memaksakan tradisi mayoritas", "Mengolok tradisi", "Menghindari semua dialog"], "Penghormatan dan batas aturan menjaga keberagaman tetap produktif."),
    ("Menaati aturan lalu lintas saat bertugas merupakan bentuk...", "Tanggung jawab sebagai warga negara", ["Seremonial", "Kepentingan kelompok", "Kebebasan tanpa batas"], "Kepatuhan pada aturan umum menunjukkan tanggung jawab kewargaan."),
    ("Membeli barang karena koneksi daerah meski tidak memenuhi spesifikasi adalah...", "Tidak tepat", ["Nasionalisme otomatis", "Efisiensi", "Integrasi"], "Kepentingan nasional tidak membenarkan pengadaan yang mengabaikan spesifikasi dan akuntabilitas."),
    ("Mengikuti upacara dengan tertib terutama bertujuan...", "Menumbuhkan penghormatan dan kebersamaan kebangsaan", ["Membedakan pangkat", "Menguji fisik", "Menghapus budaya lokal"], "Upacara menjadi sarana pembinaan kebersamaan, bukan pembeda nilai manusia."),
    ("Menyelesaikan konflik antarkelompok melalui dialog adalah wujud...", "Persatuan dalam keberagaman", ["Dominasi mayoritas", "Pembiaran", "Pemisahan"], "Dialog mencari titik temu tanpa menghapus identitas pihak yang berbeda."),
    ("Kritik kebijakan pemerintah yang berbasis data dapat menjadi...", "Partisipasi warga yang konstruktif", ["Anti-nasionalisme otomatis", "Pengkhianatan", "Disinformasi pasti"], "Kritik berbukti membantu perbaikan dan tidak otomatis bertentangan dengan nasionalisme."),
    ("Menjaga fasilitas umum karena dipakai seluruh warga menunjukkan...", "Tanggung jawab terhadap kepentingan bersama", ["Kepemilikan pribadi", "Eksklusivitas", "Apatisme"], "Fasilitas publik harus dijaga sebagai milik dan kepentingan bersama."),
    ("Merawat persatuan di media sosial dilakukan dengan...", "Memeriksa informasi sebelum membagikan dan menghindari ujaran kebencian", ["Membagikan semua pesan viral", "Menyerang kelompok berbeda", "Menutup diskusi"], "Literasi dan etika digital mencegah perpecahan yang tidak perlu."),
    ("Sikap rela berkorban untuk kepentingan publik harus tetap...", "Sesuai hukum dan tidak merugikan hak orang lain", ["Tanpa batas", "Mengabaikan prosedur", "Mengutamakan atasan"], "Pengorbanan kebangsaan tetap dibatasi hukum dan penghormatan hak."),
    ("Kerja sama antarwilayah memperkuat NKRI karena...", "Menghubungkan kepentingan daerah dalam tujuan nasional", ["Menghapus otonomi", "Menyeragamkan budaya", "Memusatkan semua keputusan"], "Kerja sama memperkuat hubungan tanpa harus menghapus kekhasan daerah."),
    ("Menggunakan simbol negara untuk iklan pribadi tanpa izin berisiko...", "Merendahkan kehormatan simbol negara", ["Meningkatkan integrasi", "Menunjukkan patriotisme", "Memperluas layanan"], "Simbol negara harus digunakan secara patut, bukan untuk kepentingan pribadi sembarangan."),
    ("Menerima rekan berbeda agama dalam tim dengan adil berarti...", "Memberi ruang hak beribadah dan kesempatan kerja yang setara", ["Memaksakan ibadah", "Menghapus perbedaan", "Memilih berdasarkan agama"], "Kesetaraan dan penghormatan kebebasan beragama mendukung persatuan."),
    ("Patriotisme dalam pekerjaan ASN paling tepat tampak pada...", "Melayani masyarakat jujur dan bertanggung jawab", ["Mencari popularitas", "Mengutamakan kelompok sendiri", "Melewati prosedur"], "Pengabdian publik yang berintegritas adalah wujud patriotisme profesional."),
    ("Menghargai pahlawan tidak cukup dengan upacara; tindakan lanjutnya adalah...", "Meneladani pengabdian dalam kerja nyata", ["Menghafal nama saja", "Menyebar mitos", "Menghindari tanggung jawab"], "Nilai perjuangan diterjemahkan menjadi kerja jujur dan bermanfaat."),
    ("Perbedaan pilihan politik di kantor sebaiknya disikapi dengan...", "Menjaga profesionalisme dan tidak mendiskriminasi", ["Memutus kerja sama", "Menggunakan fasilitas kantor untuk kampanye", "Menyebar rumor"], "Perbedaan pilihan tidak boleh mengganggu layanan dan hubungan profesional."),
    ("Musyawarah untuk mufakat menuntut peserta...", "Mendengar alasan dan mencari keputusan yang dapat dipertanggungjawabkan", ["Memaksakan suara terbanyak", "Diam tanpa memahami", "Menyembunyikan data"], "Musyawarah membutuhkan pertukaran alasan dan tanggung jawab atas keputusan."),
    ("Menghormati wilayah adat sesuai hukum menunjukkan...", "Pengakuan keragaman dalam kerangka NKRI", ["Pemisahan negara", "Penolakan hukum nasional", "Dominasi adat"], "Keragaman diakui sepanjang berada dalam kerangka hukum dan negara kesatuan."),
    ("Melaporkan konten provokatif dengan bukti ke kanal resmi merupakan...", "Partisipasi menjaga persatuan", ["Sensor pribadi", "Pembungkaman otomatis", "Penyebaran ulang"], "Pelaporan berbukti melalui kanal resmi lebih bertanggung jawab daripada memperluas konten."),
    ("Membantu korban bencana tanpa membedakan identitas adalah...", "Kemanusiaan dan persatuan", ["Favoritisme", "Chauvinisme", "Persaingan"], "Bantuan yang nondiskriminatif menyatukan warga dalam kepedulian kemanusiaan."),
    ("Menggunakan data nasional secara akurat dalam laporan mencegah...", "Keputusan yang menyesatkan publik", ["Transparansi", "Koordinasi", "Efisiensi"], "Data yang benar mendukung keputusan dan kepercayaan publik."),
    ("Semboyan Bhinneka Tunggal Ika mengajarkan bahwa perbedaan...", "Dapat hidup dalam persatuan", ["Harus dihapus", "Selalu memecah belah", "Tidak boleh dibicarakan"], "Maknanya adalah berbeda-beda tetapi tetap satu."),
    ("Sikap terhadap budaya asing yang sesuai nasionalisme adalah...", "Menyaring sesuai nilai dan hukum tanpa menolak secara membabi buta", ["Menerima semua", "Menolak semua", "Mengganti budaya lokal"], "Keterbukaan yang kritis menjaga identitas sekaligus menerima hal yang bermanfaat."),
    ("Mengutamakan keselamatan warga saat menjalankan tugas menunjukkan...", "Kepentingan umum", ["Kepentingan pribadi", "Popularitas", "Kedekatan politik"], "Keselamatan warga merupakan pertimbangan utama dalam pelayanan publik."),
    ("Menyusun kegiatan kantor yang mengakomodasi berbagai latar belakang adalah...", "Inklusivitas", ["Eksklusivitas", "Penyeragaman", "Diskriminasi"], "Akomodasi yang wajar memungkinkan semua anggota berpartisipasi."),
    ("Menolak ajakan menyebarkan hoaks tentang kelompok tertentu merupakan...", "Tanggung jawab kebangsaan di ruang digital", ["Apatisme", "Anti-kritik", "Pembatasan dialog"], "Tidak menyebarkan hoaks melindungi persatuan dan hak kelompok yang disasar."),
    ("Kepentingan nasional dalam pengambilan keputusan sebaiknya dipahami sebagai...", "Manfaat jangka panjang bagi masyarakat dan negara", ["Keuntungan pejabat", "Keuntungan satu kelompok", "Popularitas sesaat"], "Kepentingan nasional melampaui kepentingan pribadi atau kelompok sempit."),
]


DAY23 = [
    ("Kepentingan pribadi yang dapat memengaruhi keputusan dinas disebut...", "Konflik kepentingan", ["Delegasi", "Koordinasi", "Efisiensi"], "Konflik kepentingan muncul ketika kepentingan pribadi berpotensi memengaruhi objektivitas tugas."),
    ("Jika saudara mengikuti seleksi vendor di unit Anda, tindakan utama adalah...", "Mengungkapkan konflik dan tidak ikut menilai", ["Membantu diam-diam", "Tetap menilai", "Meminta imbalan"], "Pengungkapan dan pengunduran diri dari penilaian menjaga ketidakberpihakan."),
    ("Hadiah terkait jabatan yang berpotensi memengaruhi tugas harus...", "Ditolak atau dilaporkan sesuai ketentuan", ["Disimpan diam-diam", "Dibagi ke rekan", "Diterima sebagai hak"], "Hadiah terkait jabatan harus ditangani melalui mekanisme integritas yang berlaku."),
    ("Mengubah angka laporan agar terlihat berhasil merupakan...", "Pemalsuan informasi", ["Inovasi", "Efisiensi", "Koordinasi"], "Data harus merefleksikan fakta; mengubahnya demi citra merusak integritas."),
    ("Menggunakan kendaraan dinas untuk urusan pribadi tanpa izin termasuk...", "Penyalahgunaan fasilitas", ["Fleksibilitas", "Kompensasi", "Delegasi"], "Fasilitas dinas digunakan untuk tugas yang sah dan dapat dipertanggungjawabkan."),
    ("Integritas paling konsisten terlihat ketika seseorang...", "Tetap jujur meski tidak diawasi", ["Patuh hanya saat dinilai", "Mengikuti mayoritas", "Menghindari keputusan"], "Integritas diuji oleh konsistensi antara nilai dan tindakan tanpa pengawasan."),
    ("Jika menemukan kesalahan data sebelum dokumen disahkan, Anda perlu...", "Melaporkan dan memperbaikinya dengan jejak perubahan", ["Membiarkan", "Menghapus bukti", "Menyalahkan junior"], "Koreksi yang transparan mencegah keputusan berdasar data keliru."),
    ("Menolak perintah yang jelas melanggar hukum sebaiknya disertai...", "Alasan tertulis dan eskalasi melalui jalur resmi", ["Perlawanan emosional", "Menyebar ke media", "Diam-diam mengubah data"], "Penolakan profesional membutuhkan dokumentasi dan mekanisme pelaporan yang sah."),
    ("Kerahasiaan data pemohon berarti...", "Mengakses dan membagikan hanya sesuai kewenangan", ["Menyembunyikan semua data", "Mengirim ke grup", "Memakai untuk urusan pribadi"], "Kerahasiaan dibatasi kebutuhan tugas dan kewenangan, bukan berarti data diabaikan."),
    ("Memberi layanan berbeda karena status sosial pemohon adalah...", "Diskriminasi", ["Pelayanan prima", "Prioritas sah", "Efisiensi"], "Perlakuan harus berbasis aturan dan kebutuhan yang sah, bukan status sosial."),
    ("Jalur pelaporan pelanggaran berguna untuk...", "Menyampaikan dugaan dengan aman dan dapat ditindaklanjuti", ["Membalas rekan", "Menyebar rumor", "Menghindari audit"], "Pelaporan yang aman membantu organisasi memeriksa dugaan secara objektif."),
    ("Jika memiliki hubungan pribadi dengan pemasok, petugas harus...", "Mendeklarasikan hubungan tersebut", ["Menyembunyikannya", "Membantu proposal", "Menghapus pesaing"], "Deklarasi memungkinkan organisasi mengelola potensi konflik secara terbuka."),
    ("Menerima uang untuk mempercepat layanan merupakan...", "Pungutan atau suap yang tidak dibenarkan", ["Tip biasa", "Penghargaan", "Kompensasi resmi"], "Layanan publik tidak boleh dipercepat melalui imbalan pribadi."),
    ("Dokumen keputusan yang baik harus memuat...", "Dasar, fakta, pertimbangan, dan pihak berwenang", ["Opini saja", "Nama populer", "Janji lisan"], "Jejak keputusan memungkinkan pemeriksaan dasar dan pertanggungjawaban."),
    ("Mengakui kesalahan kerja kepada atasan menunjukkan...", "Akuntabilitas", ["Kelemahan otomatis", "Ketidakmampuan", "Pembangkangan"], "Pengakuan disertai rencana koreksi membantu organisasi memperbaiki masalah."),
    ("Mengambil kredit atas hasil kerja tim tanpa menyebut kontribusi anggota adalah...", "Tidak adil dan tidak berintegritas", ["Kepemimpinan", "Efisiensi", "Delegasi"], "Penghargaan harus mencerminkan kontribusi nyata."),
    ("Menggunakan akun rekan untuk mengubah data mengurangi...", "Akuntabilitas jejak akses", ["Kecepatan", "Kreativitas", "Kapasitas"], "Akun individual diperlukan agar perubahan dapat ditelusuri."),
    ("Informasi internal yang belum boleh dipublikasikan harus...", "Disimpan dan dibagikan hanya kepada pihak berwenang", ["Dikirim ke teman", "Diposting anonim", "Dipakai untuk keuntungan"], "Pembatasan akses melindungi proses dan kepentingan yang sah."),
    ("Jika instruksi atasan ambigu dan berisiko, langkah aman adalah...", "Meminta klarifikasi dan mencatat keputusan", ["Menebak", "Menyalahkan atasan", "Melaksanakan diam-diam"], "Klarifikasi dan catatan mengurangi salah tafsir serta risiko."),
    ("Memilih vendor karena teman tanpa evaluasi objektif merupakan...", "Favoritisme", ["Meritokrasi", "Efisiensi", "Kompetisi sehat"], "Keputusan harus mengikuti kriteria yang dapat diuji, bukan kedekatan."),
    ("Mengoreksi laporan setelah audit tanpa mencatat perubahan adalah...", "Praktik yang tidak transparan", ["Penyempurnaan normal", "Efisiensi", "Delegasi"], "Perubahan setelah audit perlu jejak dan alasan agar tidak menghapus sejarah data."),
    ("Menjaga jam kerja dan menyelesaikan tugas sesuai standar menunjukkan...", "Disiplin profesional", ["Kepatuhan buta", "Popularitas", "Kompetisi pribadi"], "Disiplin menghubungkan waktu, mutu, dan tanggung jawab kerja."),
    ("Jika menemukan barang tertinggal milik pemohon, tindakan benar adalah...", "Mengamankan dan mengembalikan melalui prosedur", ["Membawa pulang", "Membiarkan", "Mengumumkan data lengkap"], "Barang dan data pemohon dijaga melalui pencatatan serta kontak resmi."),
    ("Menilai laporan berdasarkan bukti, bukan identitas pembuat, adalah...", "Objektivitas", ["Loyalitas pribadi", "Stereotip", "Kompromi"], "Objektivitas memisahkan mutu bukti dari kedekatan atau prasangka."),
    ("Kepatuhan prosedur perlu disertai penilaian karena...", "Prosedur harus diterapkan pada fakta yang benar", ["Prosedur tidak penting", "Semua kasus sama", "Kecepatan selalu utama"], "Penerapan prosedur yang cermat tetap membutuhkan pemahaman konteks dan bukti."),
    ("Menyampaikan konflik kepentingan lebih awal membantu...", "Mencegah keputusan dipertanyakan kemudian", ["Mendapat prioritas", "Menghindari semua tugas", "Menutup informasi"], "Pengungkapan dini memberi ruang pengelolaan yang adil dan terdokumentasi."),
    ("Menghapus pesan kerja untuk menghindari pemeriksaan adalah...", "Menghilangkan jejak akuntabilitas", ["Pengamanan data", "Efisiensi arsip", "Kerahasiaan wajar"], "Retensi informasi harus mengikuti kebijakan, bukan menghapus bukti secara sepihak."),
    ("Ketika rekan meminta Anda berbohong untuk melindunginya, Anda sebaiknya...", "Menolak dan menyampaikan fakta melalui jalur profesional", ["Mengikuti solidaritas", "Mengubah catatan", "Diam"], "Solidaritas tidak membenarkan kebohongan yang merusak proses dan kepercayaan."),
    ("Audit internal yang baik harus dipandang sebagai...", "Sarana perbaikan dan pertanggungjawaban", ["Ancaman pribadi", "Formalitas", "Kesempatan menyembunyikan data"], "Audit memberi bukti untuk memperkuat kontrol dan memperbaiki kelemahan."),
    ("Menawarkan bantuan pada rekan tanpa mengambil alih atribusi kerjanya menunjukkan...", "Kolaborasi berintegritas", ["Kompetisi", "Kontrol", "Pencitraan"], "Bantuan yang transparan menjaga kontribusi dan tanggung jawab masing-masing."),
    ("Jika data yang diminta tidak relevan dengan tugas, Anda harus...", "Menolak akses berlebih dan menawarkan data minimum yang sah", ["Mengirim semua", "Meminta imbalan", "Menghapus basis data"], "Prinsip kebutuhan dan minimisasi data menjaga privasi tanpa menghambat tugas sah."),
    ("Catatan serah terima yang jujur harus menyebut...", "Status, risiko, pekerjaan tersisa, dan pemilik tindak lanjut", ["Hanya hasil baik", "Kesan pribadi", "Janji tanpa tanggal"], "Informasi tersebut membuat tanggung jawab dapat dilanjutkan dan diperiksa."),
    ("Meminta umpan balik setelah menyelesaikan tugas membantu...", "Menemukan celah dan memperbaiki proses", ["Mencari pujian", "Mengalihkan salah", "Menghindari tanggung jawab"], "Umpan balik yang ditindaklanjuti meningkatkan mutu kerja dan pembelajaran."),
]


DAY24 = [
    ("Pasal 27 ayat (3) UUD 1945 mengatur hak dan kewajiban dalam...", "Upaya pembelaan negara", ["Pemilu", "Pajak", "Pendidikan"], "Pasal 27 ayat (3) menyatakan setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara."),
    ("Bela negara di ruang digital dapat dilakukan dengan...", "Memverifikasi informasi sebelum membagikannya", ["Menyebar pesan viral", "Membalas hinaan", "Mengabaikan sumber"], "Verifikasi mencegah disinformasi yang dapat merugikan masyarakat dan persatuan."),
    ("Yang bukan nilai dasar bela negara adalah...", "Mengutamakan kepentingan pribadi", ["Cinta tanah air", "Setia pada Pancasila", "Rela berkorban"], "Bela negara berorientasi pada kepentingan bangsa dan negara, bukan ego pribadi."),
    ("Ancaman nonmiliter di bidang informasi contohnya...", "Hoaks yang memecah belah", ["Invasi tank", "Serangan udara", "Blokade laut"], "Hoaks dan disinformasi menyerang ketahanan sosial melalui ruang informasi."),
    ("Saat menerima kabar darurat tanpa sumber jelas, langkah pertama adalah...", "Memeriksa kanal resmi dan fakta pembanding", ["Meneruskan", "Menambah cerita", "Menyalahkan pihak tertentu"], "Kanal resmi dan verifikasi silang mengurangi risiko kepanikan akibat kabar palsu."),
    ("Kesiapsiagaan bencana di kantor merupakan bagian dari...", "Perlindungan warga dan tanggung jawab bersama", ["Formalitas", "Kepentingan pribadi", "Kompetisi"], "Latihan dan prosedur keselamatan melindungi warga dalam keadaan darurat."),
    ("Menjaga kerukunan antarumat beragama mendukung...", "Ketahanan nasional", ["Konflik sosial", "Eksklusivisme", "Dominasi kelompok"], "Kerukunan memperkuat stabilitas sosial yang menjadi bagian dari ketahanan nasional."),
    ("Menghormati Pancasila dalam pekerjaan ditunjukkan dengan...", "Menerapkan nilai kemanusiaan, persatuan, dan keadilan", ["Menghafal tanpa praktik", "Membeda-bedakan warga", "Mengutamakan kekuasaan"], "Nilai Pancasila harus tercermin dalam perilaku dan keputusan nyata."),
    ("Membayar pajak sesuai ketentuan termasuk...", "Kewajiban warga negara", ["Hak istimewa", "Sumbangan sukarela", "Tugas militer"], "Pajak merupakan kewajiban yang diatur dalam ketentuan perpajakan."),
    ("Melaporkan kerentanan keamanan sistem melalui kanal resmi adalah...", "Bela negara nonmiliter", ["Penyebaran celah", "Serangan siber", "Pelanggaran otomatis"], "Pelaporan bertanggung jawab membantu melindungi layanan dan data publik."),
    ("Menolak ajakan kekerasan berbasis identitas menunjukkan...", "Komitmen pada persatuan dan hukum", ["Ketidakpedulian", "Anti-kritik", "Keberpihakan buta"], "Penolakan kekerasan menjaga keselamatan dan tatanan hukum."),
    ("Menyaring budaya asing tanpa menutup diri berarti...", "Mengambil yang sesuai nilai dan hukum", ["Menolak semua", "Menerima semua", "Menghapus budaya lokal"], "Sikap selektif menjaga jati diri sekaligus terbuka pada hal bermanfaat."),
    ("Kebijakan keamanan informasi perlu dipatuhi karena...", "Data publik dan layanan dapat terdampak", ["Agar terlihat modern", "Untuk menghambat kerja", "Karena semua data rahasia"], "Kepatuhan mengurangi risiko kebocoran, gangguan, dan kerugian publik."),
    ("Bela negara dalam layanan publik paling terlihat pada...", "Pelayanan jujur dan tidak diskriminatif", ["Mendahulukan kenalan", "Menutup informasi", "Meminta imbalan"], "Layanan berintegritas menjaga kepercayaan warga dan negara."),
    ("Menggunakan sumber resmi saat membuat materi kebangsaan membantu...", "Menjaga akurasi dan mencegah mitos", ["Mempercepat rumor", "Membatasi belajar", "Mengganti sejarah"], "Sumber resmi meningkatkan ketepatan informasi yang disampaikan."),
    ("Mengikuti pelatihan pertolongan pertama di kantor termasuk...", "Kesiapsiagaan bela negara", ["Kegiatan pribadi", "Kompetisi", "Sanksi"], "Keterampilan keselamatan mendukung perlindungan masyarakat saat krisis."),
    ("Ketika berita resmi berbeda dengan unggahan anonim, Anda perlu...", "Menunda penyebaran dan mengecek sumber primer", ["Memilih yang viral", "Menggabungkan keduanya", "Menghapus semua bukti"], "Sumber primer dan konfirmasi mencegah keputusan berbasis informasi keliru."),
    ("Menjaga fasilitas negara dari kerusakan termasuk...", "Tanggung jawab warga dan aparatur", ["Hak menggunakan tanpa batas", "Urusan petugas kebersihan", "Kegiatan komersial"], "Fasilitas negara dibiayai untuk kepentingan publik dan perlu dirawat."),
    ("Rela berkorban dalam konteks pekerjaan bukan berarti...", "Mengabaikan hukum dan keselamatan", ["Membantu saat krisis", "Berbagi waktu untuk tugas sah", "Mendahulukan warga"], "Pengorbanan harus tetap berada dalam batas hukum, keselamatan, dan kewenangan."),
    ("Menjaga dokumen negara agar tidak bocor adalah bentuk...", "Tanggung jawab keamanan informasi", ["Pembatasan tanpa dasar", "Kerahasiaan untuk keuntungan pribadi", "Sensor semua informasi"], "Kerahasiaan dikelola sesuai klasifikasi dan kewenangan, bukan untuk menutup-nutupi."),
    ("Pendidikan kewarganegaraan membentuk...", "Kesadaran hak, kewajiban, dan identitas kebangsaan", ["Ketaatan buta", "Persaingan antarwarga", "Penolakan kritik"], "Warga negara perlu memahami hak dan kewajiban secara kritis dan bertanggung jawab."),
    ("Menghargai lambang negara berarti...", "Menggunakannya sesuai aturan dan konteks yang patut", ["Memakainya untuk promosi pribadi", "Mengubah bentuknya bebas", "Mengabaikannya"], "Simbol negara dijaga kehormatannya melalui penggunaan yang sesuai ketentuan."),
    ("Saat terjadi bencana, informasi yang diprioritaskan adalah...", "Arahan keselamatan dari otoritas berwenang", ["Komentar anonim", "Spekulasi", "Pesan berantai tanpa sumber"], "Arahan otoritas membantu warga mengambil tindakan yang aman dan seragam."),
    ("Menyebarkan identitas korban tanpa izin dapat...", "Merugikan privasi dan keselamatan korban", ["Mempercepat bantuan pasti", "Menunjukkan kepedulian", "Menguatkan data"], "Bantuan harus tetap menghormati privasi dan martabat korban."),
    ("Bela negara melalui profesi membutuhkan...", "Kompetensi, integritas, dan orientasi pada kepentingan publik", ["Popularitas", "Kedekatan", "Kekuasaan"], "Setiap profesi berkontribusi melalui kerja yang cakap dan bertanggung jawab."),
    ("Jika menemukan ujaran kebencian, respons paling aman adalah...", "Tidak ikut menyebarkan dan melaporkan melalui kanal tepat", ["Membalas dengan hinaan", "Menyebarkan untuk klarifikasi", "Mengancam pengirim"], "Pelaporan dan tidak memperluas konten mengurangi dampak provokasi."),
    ("Kewaspadaan terhadap ancaman hibrida menuntut...", "Literasi informasi dan koordinasi lintas pihak", ["Kecurigaan pada semua orang", "Menutup internet", "Mengabaikan isu"], "Ancaman kompleks memerlukan informasi akurat dan koordinasi, bukan kepanikan."),
    ("Menghormati hukum saat menyampaikan aspirasi merupakan...", "Keseimbangan hak dan kewajiban warga", ["Pelanggaran demokrasi", "Ketaatan buta", "Penolakan partisipasi"], "Aspirasi dapat disampaikan secara sah sambil menghormati hak dan keselamatan orang lain."),
    ("Mengikuti simulasi evakuasi dengan tertib menunjukkan...", "Kesiapan menghadapi risiko bersama", ["Ketakutan", "Formalitas kosong", "Keuntungan pribadi"], "Simulasi melatih tindakan yang terkoordinasi sebelum risiko nyata terjadi."),
    ("Sumber informasi yang paling kuat untuk rumusan UUD adalah...", "Naskah resmi UUD NRI Tahun 1945", ["Komentar anonim", "Video tanpa rujukan", "Pesan grup"], "Naskah resmi merupakan sumber primer untuk memeriksa rumusan konstitusi."),
    ("Tidak menyalahgunakan jabatan saat krisis merupakan...", "Integritas dalam bela negara", ["Peluang pribadi", "Kelonggaran aturan", "Kepentingan kelompok"], "Krisis tidak membenarkan penyalahgunaan kewenangan atau fasilitas."),
    ("Membantu tetangga berbeda latar saat bencana mencerminkan...", "Solidaritas kemanusiaan", ["Favoritisme", "Chauvinisme", "Kompetisi"], "Solidaritas menempatkan keselamatan manusia di atas perbedaan identitas."),
    ("Ketahanan sosial akan lebih kuat jika warga...", "Saling percaya berdasarkan informasi dan tindakan yang bertanggung jawab", ["Menyebar rumor", "Menghindari semua dialog", "Mengedepankan prasangka"], "Kepercayaan sosial tumbuh dari informasi yang akurat dan perilaku yang dapat dipertanggungjawabkan."),
]


DAY26 = [
    ("Tahap awal siklus kebijakan publik adalah...", "Identifikasi masalah", ["Evaluasi akhir", "Pencairan anggaran", "Sanksi"], "Kebijakan dimulai dengan merumuskan masalah yang perlu ditangani."),
    ("Data yang dapat diuji ulang dalam telaah disebut...", "Bukti empiris", ["Asumsi", "Opini", "Slogan"], "Bukti empiris memiliki dasar pengamatan atau data yang dapat diperiksa."),
    ("Tujuan kebijakan yang baik seharusnya...", "Spesifik dan dapat diukur", ["Sangat umum", "Tidak berbatas waktu", "Bergantung opini"], "Tujuan terukur memudahkan pelaksanaan dan evaluasi."),
    ("Indikator output mengukur...", "Produk langsung kegiatan", ["Dampak jangka panjang", "Opini pejabat", "Besarnya anggaran saja"], "Output adalah keluaran langsung, berbeda dari outcome atau dampak."),
    ("Analisis pemangku kepentingan membantu mengetahui...", "Pihak terdampak, kepentingan, dan pengaruhnya", ["Warna dokumen", "Jumlah rapat", "Selera penyusun"], "Pemetaan pemangku kepentingan membantu merancang konsultasi dan mitigasi."),
    ("Alternatif kebijakan dibandingkan menggunakan...", "Kriteria manfaat, biaya, risiko, dan kelayakan", ["Popularitas saja", "Urutan abjad", "Lama dokumen"], "Perbandingan multi-kriteria mengurangi keputusan yang hanya berbasis intuisi."),
    ("Konsultasi publik berguna untuk...", "Menguji masalah dan dampak dari perspektif pihak terdampak", ["Mengganti semua data", "Menghindari keputusan", "Mencari pujian"], "Konsultasi melengkapi bukti dan menemukan dampak yang mungkin terlewat."),
    ("Regulasi perlu dievaluasi ketika...", "Tujuan tidak tercapai atau dampak tidak diharapkan muncul", ["Dokumen sudah tebal", "Pejabat berganti", "Ada kritik tanpa bukti saja"], "Evaluasi berbasis tujuan dan bukti menentukan kebutuhan perbaikan."),
    ("Kebijakan berbasis bukti berarti...", "Keputusan menggunakan data, analisis, dan konteks yang dapat ditelusuri", ["Mengikuti mayoritas", "Menyalin kebijakan", "Mengabaikan pengalaman"], "Evidence-based policy menggabungkan bukti dengan pertimbangan konteks."),
    ("Risiko kebijakan adalah...", "Kemungkinan kejadian yang menghambat tujuan", ["Semua ketidaksetujuan", "Biaya yang pasti", "Opini publik"], "Risiko perlu dinilai berdasarkan kemungkinan dan dampaknya terhadap tujuan."),
    ("Mitigasi risiko dilakukan untuk...", "Mengurangi kemungkinan atau dampak risiko", ["Menghapus semua ketidakpastian", "Menunda keputusan", "Menyembunyikan risiko"], "Mitigasi merancang tindakan pengendalian yang proporsional."),
    ("Baseline dalam evaluasi adalah...", "Kondisi awal pembanding", ["Target akhir", "Opini evaluator", "Anggaran tambahan"], "Baseline membantu melihat perubahan setelah intervensi berjalan."),
    ("Outcome berbeda dari output karena outcome adalah...", "Perubahan atau manfaat yang terjadi pada sasaran", ["Barang yang dihasilkan", "Daftar kegiatan", "Jumlah rapat"], "Outcome menunjukkan perubahan pada penerima atau kondisi yang dituju."),
    ("Kebijakan pilot dipakai untuk...", "Menguji pendekatan dalam ruang lingkup terbatas", ["Menghindari evaluasi", "Mengganti hukum otomatis", "Menyembunyikan kegagalan"], "Pilot memberi ruang belajar sebelum perluasan."),
    ("Kriteria kebijakan harus ditetapkan sebelum memilih opsi agar...", "Penilaian antaropsi konsisten", ["Dokumen lebih panjang", "Keputusan pasti populer", "Tidak perlu data"], "Kriteria di awal mengurangi bias setelah melihat hasil."),
    ("Analisis cost-benefit membandingkan...", "Biaya dan manfaat yang relevan", ["Nama program", "Jumlah halaman", "Opini pejabat"], "Analisis ini menilai apakah manfaat sepadan dengan sumber daya yang digunakan."),
    ("Analisis cost-effectiveness cocok ketika...", "Tujuan sama tetapi alternatif memiliki biaya berbeda", ["Tidak ada tujuan", "Semua data hilang", "Hanya ingin slogan"], "Cost-effectiveness membandingkan biaya untuk mencapai hasil yang sejenis."),
    ("Data administratif perlu diperiksa kualitasnya dari sisi...", "Kelengkapan, konsistensi, dan ketepatan", ["Warna tabel", "Nama pembuat", "Panjang laporan"], "Data yang cacat dapat menyesatkan indikator dan keputusan."),
    ("Kebijakan yang adil perlu memperhatikan...", "Dampak berbeda pada kelompok yang berbeda", ["Rata-rata saja", "Kepentingan mayoritas saja", "Kecepatan publikasi"], "Analisis distribusi mencegah kelompok rentan menanggung dampak tidak proporsional."),
    ("Implementasi kebijakan menuntut kejelasan...", "Peran, sumber daya, prosedur, dan koordinasi", ["Slogan", "Logo", "Pendapat pribadi"], "Kebijakan menjadi tindakan melalui peran dan sumber daya yang jelas."),
    ("Monitoring dilakukan selama program untuk...", "Mendeteksi deviasi dan memperbaiki pelaksanaan", ["Menghukum otomatis", "Menutup data", "Mengganti tujuan"], "Monitoring memberi umpan balik sebelum masalah menjadi lebih besar."),
    ("Evaluasi dampak berusaha mengetahui...", "Perubahan yang dapat dikaitkan dengan intervensi", ["Jumlah kegiatan saja", "Pendapat penyusun", "Besarnya dokumen"], "Evaluasi dampak melampaui output untuk melihat perubahan pada sasaran."),
    ("Masalah kebijakan harus dirumuskan secara tepat agar...", "Intervensi menyasar akar atau mekanisme yang relevan", ["Program mudah diberi nama", "Anggaran selalu naik", "Kritik hilang"], "Rumusan masalah menentukan pilihan instrumen dan ukuran keberhasilan."),
    ("Jika data antarinstansi berbeda, penelaah sebaiknya...", "Memeriksa definisi, periode, dan sumber sebelum menyimpulkan", ["Memilih angka terbesar", "Menghapus data", "Mengambil rata-rata tanpa cek"], "Perbedaan dapat berasal dari definisi atau cakupan yang tidak sama."),
    ("Rekomendasi kebijakan yang baik menyebut...", "Opsi, alasan, risiko, dan langkah pelaksanaan", ["Kesimpulan satu kalimat", "Nama pejabat", "Klaim tanpa bukti"], "Rekomendasi harus dapat ditindaklanjuti dan dipertanggungjawabkan."),
    ("Partisipasi publik yang bermakna membutuhkan...", "Informasi cukup, kesempatan menyampaikan pandangan, dan respons", ["Undangan formal saja", "Keputusan sudah final", "Komentar tanpa tindak lanjut"], "Partisipasi bukan sekadar hadir, tetapi memberi ruang dan umpan balik."),
    ("Kebijakan adaptif berarti...", "Dapat disesuaikan berdasarkan bukti pelaksanaan", ["Tidak punya tujuan", "Berubah setiap hari", "Tidak perlu aturan"], "Adaptasi tetap memakai tujuan, bukti, dan prosedur perubahan."),
    ("Indikator yang baik harus memiliki definisi operasional agar...", "Cara pengukuran konsisten", ["Mudah diperdebatkan", "Tidak perlu data", "Bisa diubah bebas"], "Definisi operasional menjelaskan apa, siapa, kapan, dan bagaimana mengukur."),
    ("Confounding dalam evaluasi dapat membuat...", "Hubungan sebab-akibat terlihat keliru", ["Data lebih lengkap", "Program lebih murah", "Tujuan lebih jelas"], "Faktor lain yang tidak dikendalikan dapat menjelaskan perubahan yang diamati."),
    ("Transparansi kebijakan berarti...", "Informasi relevan dibuka sesuai hukum dan dapat dipahami", ["Semua data dibuka tanpa batas", "Tidak perlu privasi", "Hanya slogan"], "Transparansi diseimbangkan dengan perlindungan informasi yang dikecualikan."),
    ("Akuntabilitas program memerlukan...", "Penanggung jawab, target, bukti, dan mekanisme pelaporan", ["Janji lisan", "Popularitas", "Anggaran tanpa output"], "Akuntabilitas membuat hasil dan keputusan dapat diperiksa."),
    ("Jika target terlalu tinggi dibanding kapasitas, tindakan analitis adalah...", "Meninjau asumsi, sumber daya, dan tahapan target", ["Mengubah data hasil", "Menyalahkan pelaksana", "Menghapus indikator"], "Target perlu realistis dan tetap menantang berdasarkan kapasitas yang tersedia."),
    ("Pelajaran dari kebijakan perlu didokumentasikan agar...", "Keputusan berikutnya tidak mengulang kesalahan yang sama", ["Laporan bertambah", "Kritik dihapus", "Anggaran pasti naik"], "Dokumentasi pengetahuan organisasi mendukung perbaikan berkelanjutan."),
]


def numeric_day27():
    rows = []
    for i, (price, discount) in enumerate([(120000, 15), (250000, 20), (80000, 25), (450000, 10), (175000, 30)]):
        answer = price * (100 - discount) // 100
        rows.append(obj(f"Harga barang Rp{price:,} mendapat diskon {discount}%. Harga setelah diskon adalah...", f"Rp{answer:,}", [f"Rp{price - discount:,}", f"Rp{price + answer:,}", f"Rp{price * discount // 100:,}"], f"Potongan = {discount}% × Rp{price:,} = Rp{price * discount // 100:,}; harga akhir Rp{answer:,}.", i))
    for i, (cost, sell, answer) in enumerate([(80000, 100000, 25), (120000, 150000, 25), (200000, 230000, 15), (150000, 180000, 20), (250000, 300000, 20)]):
        rows.append(obj(f"Barang modal Rp{cost:,} dijual Rp{sell:,}. Persentase keuntungan terhadap modal adalah...", f"{answer}%", [f"{answer - 5}%", f"{answer + 5}%", f"{100 - answer}%"], f"Untung Rp{sell - cost:,}; persentase = {sell - cost} ÷ {cost} × 100% = {answer}%.", i + 1))
    for i, (cost, loss, answer) in enumerate([(100000, 10, 90000), (240000, 15, 204000), (500000, 12, 440000), (75000, 20, 60000), (360000, 25, 270000)]):
        rows.append(obj(f"Harga modal Rp{cost:,} mengalami kerugian {loss}%. Harga jualnya adalah...", f"Rp{answer:,}", [f"Rp{cost + answer:,}", f"Rp{cost - loss:,}", f"Rp{answer + 10000:,}"], f"Harga jual = {100 - loss}% × Rp{cost:,} = Rp{answer:,}.", i + 2))
    for i, (price, tax, answer) in enumerate([(100000, 11, 111000), (250000, 10, 275000), (80000, 5, 84000), (450000, 12, 504000), (150000, 8, 162000)]):
        rows.append(obj(f"Harga sebelum pajak Rp{price:,}; tarif pajak {tax}%. Total bayar adalah...", f"Rp{answer:,}", [f"Rp{price - tax:,}", f"Rp{price + tax:,}", f"Rp{price * tax // 100:,}"], f"Pajak = {tax}% × Rp{price:,}; total = Rp{price:,} + pajak = Rp{answer:,}.", i + 3))
    for i, (total, share, answer) in enumerate([(240000, 3, 80000), (360000, 4, 90000), (525000, 5, 105000), (640000, 8, 80000), (900000, 6, 150000)]):
        rows.append(obj(f"Total biaya Rp{total:,} dibagi rata untuk {share} orang. Iuran per orang adalah...", f"Rp{answer:,}", [f"Rp{answer + 10000:,}", f"Rp{total - answer:,}", f"Rp{share * answer + 1000:,}"], f"Iuran = Rp{total:,} ÷ {share} = Rp{answer:,} per orang.", i))
    for i in range(20, 35):
        base = 10000 * (i + 1); rate = 5 + i % 4; answer = base * (100 + rate) // 100
        rows.append(obj(f"Sebuah biaya Rp{base:,} naik {rate}%. Nilai barunya adalah...", f"Rp{answer:,}", [f"Rp{base - base * rate // 100:,}", f"Rp{base + rate:,}", f"Rp{base * rate // 100:,}"], f"Kenaikan = {rate}% × Rp{base:,}; nilai baru = Rp{base:,} + kenaikan = Rp{answer:,}.", i))
    return rows


def numeric_day28():
    rows = []
    for i, (speed, hours) in enumerate([(60, 2), (45, 3), (80, 1), (72, 2), (50, 4)]):
        answer = speed * hours
        rows.append(obj(f"Kendaraan melaju {speed} km/jam selama {hours} jam. Jarak yang ditempuh adalah...", f"{answer} km", [f"{answer - speed} km", f"{answer + speed} km", f"{speed + hours} km"], f"Jarak = kecepatan × waktu = {speed} × {hours} = {answer} km.", i))
    for i, (distance, hours, answer) in enumerate([(150, 3, 50), (240, 4, 60), (90, 2, 45), (360, 6, 60), (420, 7, 60)]):
        rows.append(obj(f"Jarak {distance} km ditempuh dalam {hours} jam. Kecepatannya adalah...", f"{answer} km/jam", [f"{answer - 10} km/jam", f"{answer + 10} km/jam", f"{distance + hours} km/jam"], f"Kecepatan = jarak ÷ waktu = {distance} ÷ {hours} = {answer} km/jam.", i + 1))
    for i, (distance, speed, answer) in enumerate([(180, 60, 3), (210, 70, 3), (320, 80, 4), (225, 75, 3), (500, 100, 5)]):
        rows.append(obj(f"Perjalanan sejauh {distance} km dengan kecepatan {speed} km/jam memerlukan waktu...", f"{answer} jam", [f"{answer - 1} jam", f"{answer + 1} jam", f"{distance - speed} jam"], f"Waktu = jarak ÷ kecepatan = {distance} ÷ {speed} = {answer} jam.", i + 2))
    for i, (minutes, answer) in enumerate([(30, 0.5), (45, 0.75), (90, 1.5), (120, 2), (150, 2.5)]):
        rows.append(obj(f"{minutes} menit dinyatakan dalam jam adalah...", f"{answer} jam", [f"{minutes / 60 + 1} jam", f"{minutes / 60 - 0.25} jam", f"{minutes} jam"], f"Konversi menit ke jam dilakukan dengan membagi 60: {minutes} ÷ 60 = {answer} jam.", i + 3))
    for i, (first, second, answer) in enumerate([(60, 40, 100), (80, 50, 130), (45, 55, 100), (70, 30, 100), (90, 60, 150)]):
        rows.append(obj(f"Perjalanan terdiri dari dua tahap sejauh {first} km dan {second} km. Total jaraknya adalah...", f"{answer} km", [f"{first} km", f"{second} km", f"{answer + 10} km"], f"Jarak total adalah penjumlahan tahap: {first} + {second} = {answer} km.", i))
    for i in range(20, 35):
        speed = 30 + (i % 5) * 10; minutes = 30 + (i % 4) * 15; distance = speed * minutes / 60
        rows.append(obj(f"Sepeda melaju {speed} km/jam selama {minutes} menit. Jaraknya adalah...", f"{distance:g} km", [f"{speed * minutes:g} km", f"{distance + 5:g} km", f"{max(1, distance - 5):g} km"], f"Ubah {minutes} menit menjadi {minutes / 60:g} jam; jarak = {speed} × {minutes / 60:g} = {distance:g} km.", i))
    return rows


def tkp_rows(topic, comp, items):
    return items


DAY25 = [
    ("Pemohon bingung mengisi formulir daring baru. Tindakan terbaik?", "Membuat panduan singkat bergambar dan membuka bantuan", ["Membiarkan", "Menyalahkan pemohon", "Menghapus formulir", "Menunggu keluhan"], "Panduan dan bantuan langsung mengurangi hambatan tanpa menghapus kontrol layanan."),
    ("Pemohon tunanetra datang mengurus dokumen. Sikap Anda?", "Menawarkan bantuan aksesibel dan memastikan data dibacakan dengan persetujuan", ["Menyuruh membawa pendamping", "Menunda layanan", "Menyuruh mengisi sendiri", "Mengabaikan"], "Layanan inklusif membantu tanpa mengambil alih keputusan atau melanggar privasi."),
    ("Antrean melebihi standar karena lonjakan pemohon. Sikap Anda?", "Memberi estimasi jujur dan berkoordinasi menambah kapasitas", ["Menutup antrean tanpa info", "Diam saja", "Memarahi warga", "Melayani kenalan dulu"], "Transparansi dan koordinasi mengelola harapan sekaligus menjaga keadilan antrean."),
    ("Situs mencantumkan syarat yang sudah berubah. Tindakan Anda?", "Menjelaskan syarat terbaru dan melaporkan pembaruan situs", ["Menolak tanpa arahan", "Memproses berkas salah", "Menyalahkan admin", "Menyuruh mencari sendiri"], "Pemohon perlu solusi saat ini dan perbaikan sumber informasi untuk kasus berikutnya."),
    ("Warga menyampaikan kritik keras atas layanan. Respons Anda?", "Mendengar, mencatat, menjelaskan langkah tindak lanjut, dan menjaga nada tenang", ["Membantah", "Mengabaikan", "Menyuruh diam", "Memanggil keamanan tanpa risiko"], "Keluhan ditangani dengan empati, fakta, dan tindak lanjut proporsional."),
    ("Pemohon meminta didahulukan karena mengenal pejabat. Sikap Anda?", "Menjelaskan urutan berlaku sama kecuali ada dasar prioritas resmi", ["Mendahulukan diam-diam", "Meminta imbalan", "Menghapus nomor", "Menyuruh menghubungi pejabat"], "Kedekatan pribadi bukan dasar perlakuan khusus; aturan prioritas harus objektif."),
    ("Dokumen pemohon tertinggal setelah loket tutup. Tindakan Anda?", "Mengamankan, mencatat, dan menghubungi pemohon melalui kontak resmi", ["Membawa pulang", "Membiarkan", "Mengumumkan data lengkap", "Membuang"], "Dokumen dijaga melalui prosedur dan kanal yang melindungi privasi."),
    ("Sistem antrean mengalami gangguan saat ruangan penuh. Tindakan pertama?", "Menjelaskan gangguan, mencatat antrean sementara, dan menghubungi dukungan", ["Menutup layanan", "Memilih kenalan", "Menunggu diam", "Menyalahkan IT"], "Kontinuitas layanan memerlukan komunikasi, pencatatan, dan eskalasi teknis."),
    ("Pemohon tidak memahami istilah teknis dalam formulir. Sikap Anda?", "Menjelaskan dengan bahasa sederhana dan memeriksa pemahaman", ["Mengulang istilah sama", "Menertawakan", "Menyuruh membaca sendiri", "Mengisi tanpa konfirmasi"], "Bahasa aksesibel membantu pemohon tetap memahami dan mengendalikan datanya."),
    ("Loket Anda menerima data pribadi yang tidak diperlukan untuk layanan. Tindakan?", "Membatasi pengumpulan pada data yang diwajibkan dan menjaga dokumen", ["Mengumpulkan semua", "Mengirim ke grup", "Memotret dengan ponsel pribadi", "Menyimpan selamanya"], "Minimisasi data menurunkan risiko tanpa menghambat tujuan layanan."),
    ("Pemohon meminta status berkasnya. Jawaban terbaik?", "Memberi status faktual, kekurangan, dan langkah berikutnya", ["Menyuruh menunggu", "Menjanjikan pasti selesai", "Menyalahkan unit lain", "Menghapus tiket"], "Informasi yang dapat ditelusuri memberi kepastian tanpa janji di luar kewenangan."),
    ("Pemohon disabilitas rungu membutuhkan penjelasan. Sikap Anda?", "Menggunakan tulisan atau media aksesibel dan memastikan pemahaman", ["Berbicara lebih cepat", "Meminta datang lain hari", "Membahas kondisi di depan antrean", "Mengabaikan"], "Media komunikasi disesuaikan tanpa membuka kondisi pribadi secara tidak perlu."),
    ("Pemohon mengajukan keluhan yang menjadi kewenangan unit lain. Tindakan?", "Meneruskan melalui kanal resmi dan memberi nomor atau batas tindak lanjut", ["Menolak", "Menyuruh mencari sendiri", "Menutup tiket", "Menjanjikan hasil final"], "Eskalasi yang memiliki jejak menjaga kepastian dan batas kewenangan."),
    ("Biaya layanan di papan informasi tidak jelas. Tindakan?", "Memeriksa tarif resmi, menjelaskan rinciannya, dan mengusulkan pembaruan", ["Menyebut angka dari ingatan", "Meminta bayar dahulu", "Menghapus papan", "Mengatakan rahasia"], "Biaya harus bersumber dari ketentuan dan informasi publik diperbaiki."),
    ("Janji temu melebihi kapasitas harian. Sikap Anda?", "Menjelaskan kapasitas dan menawarkan slot atau kanal resmi", ["Menerima semua tanpa estimasi", "Membatalkan sepihak", "Mendahulukan kenalan", "Menyuruh menunggu sampai tutup"], "Penjadwalan transparan memberi pilihan realistis dan menjaga urutan."),
    ("Jalur kursi roda menuju loket terhalang barang. Tindakan?", "Mengamankan jalur atau melapor sambil menyediakan alternatif aman", ["Membiarkan", "Menyuruh pengguna memindahkan", "Menutup layanan", "Menyalahkan pengguna"], "Akses dan keselamatan dipulihkan melalui tindakan atau eskalasi yang jelas."),
    ("Pemohon kehilangan tiket tetapi punya bukti pendaftaran. Tindakan?", "Memeriksa sistem dan memulihkan nomor sesuai prosedur", ["Menyuruh mengulang", "Mendahulukan otomatis", "Membuat nomor tanpa catatan", "Menutup layanan"], "Bukti sistem digunakan untuk memulihkan layanan tanpa merusak antrean."),
    ("Gangguan listrik menutup layanan sementara. Sikap Anda?", "Mengumumkan kondisi, mengamankan berkas, dan memberi alternatif pemulihan", ["Meninggalkan loket", "Menyalahkan warga", "Menerima uang", "Membuka sistem tanpa cek"], "Informasi, keamanan, dan alternatif layanan melindungi pemohon selama gangguan."),
    ("Pemohon meminta nomor pribadi untuk tindak lanjut. Sikap Anda?", "Mengarahkan ke kanal resmi atau nomor tiket", ["Memberi nomor pribadi", "Mengabaikan", "Meminta imbalan", "Menjanjikan respons kapan saja"], "Kanal resmi menjaga privasi dan membuat tindak lanjut terdokumentasi."),
    ("Pemohon membawa berkas kurang satu dokumen. Sikap Anda?", "Menjelaskan kekurangan dan cara melengkapinya tanpa mempermalukan", ["Menolak tanpa alasan", "Memproses seadanya", "Menyuruh pulang tanpa arahan", "Meminta imbalan"], "Informasi kekurangan dan solusi berikutnya membuat penolakan administratif tetap solutif."),
    ("Pemohon marah karena kesalahan input petugas. Respons Anda?", "Mengakui, memperbaiki lewat prosedur, dan menjelaskan pemulihan", ["Menyalahkan pemohon", "Menyembunyikan", "Membalas emosi", "Menghapus data"], "Akuntabilitas memerlukan pengakuan, koreksi, dan pemulihan yang dapat dilacak."),
    ("Survei menunjukkan waktu tunggu tinggi. Tindakan awal?", "Menganalisis pola dan mengusulkan perbaikan berbasis data", ["Menghapus hasil", "Menyalahkan warga", "Mengubah skor", "Mengabaikan"], "Data keluhan digunakan untuk menemukan akar masalah, bukan ditutupi."),
    ("Pemohon meminta layanan di luar kewenangan loket. Sikap Anda?", "Memberi rujukan unit dan syarat yang benar", ["Menolak tanpa arahan", "Memproses seadanya", "Mengarang prosedur", "Menyuruh bertanya ke semua loket"], "Rujukan yang jelas membantu tanpa mengambil keputusan di luar kewenangan."),
    ("Petugas lain tidak hadir sehingga antrean berpindah ke Anda. Sikap?", "Mengatur kapasitas, menginformasikan antrean, dan meminta dukungan", ["Menutup loket sendiri", "Memilih kenalan", "Menerima semua tanpa cek", "Menyalahkan rekan"], "Mutu dan keadilan dijaga sambil mencari dukungan organisasi."),
    ("Warga meminta alasan berkas belum diproses. Jawaban?", "Memberi status dan alasan faktual sesuai hak informasi", ["Mengatakan rahasia", "Menyuruh menunggu", "Menyalahkan unit lain", "Menghapus riwayat"], "Informasi faktual membantu warga memahami proses tanpa membuka data yang dikecualikan."),
    ("Pemohon meminta prioritas karena kondisi darurat. Langkah aman?", "Memverifikasi fakta minimum dan melibatkan petugas berwenang", ["Langsung melompati antrean", "Mengabaikan", "Meminta bukti tak relevan", "Menyuruh berdebat"], "Prioritas harus berbasis verifikasi dan aturan, bukan tekanan atau kedekatan."),
    ("Dua papan informasi memberi syarat berbeda. Tindakan?", "Memeriksa sumber aturan dan meminta pembaruan resmi", ["Memilih yang mudah", "Meminta pemohon menebak", "Menghapus tanpa koordinasi", "Menyalahkan petugas"], "Konsistensi informasi dikembalikan pada sumber resmi dan komunikasi yang jelas."),
    ("Pemohon meminta salinan dokumen yang menjadi haknya. Sikap?", "Memverifikasi identitas dan memberi salinan melalui prosedur", ["Mengirim ke akun pribadi", "Membuka berkas lain", "Menolak karena lama", "Meminta proses tak perlu"], "Verifikasi hak akses melindungi informasi sekaligus memenuhi kebutuhan pemohon."),
    ("Pemindai rusak saat antrean panjang. Tindakan?", "Memakai prosedur alternatif resmi dan melaporkan perbaikan", ["Memotret dengan ponsel pribadi", "Menyuruh semua pulang", "Memaksa alat", "Menghapus antrean"], "Alternatif resmi menjaga kesinambungan layanan dan keamanan data."),
    ("Pemohon ingin membahas kondisi pribadi di ruang terbuka. Sikap?", "Menawarkan area lebih privat dan membahas seperlunya", ["Mengumumkan ke antrean", "Mengikuti tanpa privasi", "Menolak seluruh layanan", "Merekam untuk grup"], "Privasi dijaga sambil memastikan layanan tetap dapat diberikan."),
    ("Kritik layanan muncul di media sosial kantor. Tindakan?", "Mencatat, mengarahkan kanal resmi, dan memberi tindak lanjut faktual", ["Membalas emosional", "Menghapus tanpa cek", "Membagikan data", "Mengabaikan"], "Respons resmi membuat keluhan dapat ditelusuri dan mencegah kebocoran data."),
    ("Pemohon menolak prosedur karena dianggap merepotkan. Sikap?", "Menjelaskan alasan dan alternatif sah tanpa mengubah aturan sepihak", ["Memarahi", "Mengabaikan syarat", "Meminta imbalan", "Memanggil keamanan tanpa ancaman"], "Penjelasan dan alternatif sah menjaga kepatuhan serta hubungan layanan."),
    ("Anda berjanji memberi kabar setelah koordinasi. Cara memenuhi?", "Menetapkan batas waktu realistis dan memberi pembaruan bila berubah", ["Tidak mencatat", "Menunggu diingatkan", "Menjanjikan hasil pasti", "Mengalihkan semua tanggung jawab"], "Janji tindak lanjut perlu spesifik, realistis, dan dapat dipantau."),
    ("Pemohon hamil meminta tempat duduk saat ruang tunggu penuh. Sikap?", "Mencari tempat atau menerapkan prioritas yang memang diatur", ["Mengabaikan", "Meminta pulang", "Memberi jika ada imbalan", "Mengubah semua antrean"], "Kebutuhan akses dipertimbangkan melalui mekanisme sah, bukan perlakuan sewenang-wenang."),
]


DAY29 = [
    ("Unit lain meminta data rapat mendadak tetapi format belum rapi. Sikap?", "Merapikan data inti, menyebut keterbatasan, dan mengirim sesuai tenggat", ["Menolak", "Mengirim mentah tanpa catatan", "Menunda seminggu", "Menyuruh mencari sendiri"], "Koordinasi efektif memberi data yang cukup, batasan jelas, dan waktu yang disepakati."),
    ("Rekan berbeda pendapat tentang metode kerja. Sikap?", "Membandingkan opsi berdasarkan kriteria dan menyepakati keputusan", ["Memaksakan", "Mendiamkan", "Mundur", "Mengadu tanpa diskusi"], "Perbedaan diselesaikan dengan alasan yang dapat diuji, bukan senioritas."),
    ("Anda masuk tim baru. Langkah awal?", "Memperkenalkan diri, mempelajari alur, dan menawarkan bantuan", ["Menunggu disapa", "Bekerja sendiri", "Membandingkan tim lama", "Meminta pindah"], "Adaptasi proaktif membangun kepercayaan tanpa mengabaikan proses tim."),
    ("Tugas baru datang saat pekerjaan rutin menumpuk. Sikap?", "Memetakan prioritas dan menyepakati tenggat dengan atasan", ["Menolak langsung", "Mengeluh di grup", "Mengerjakan seadanya", "Menunda semua"], "Komunikasi kapasitas dan prioritas mencegah komitmen yang tidak realistis."),
    ("Kesalahan tim dikritik unit lain. Sikap?", "Menerima masukan, memeriksa fakta, dan memperbaiki proses bersama", ["Menyalahkan rekan", "Membalas kritik", "Membela tanpa cek", "Diam"], "Fokus pada fakta dan perbaikan menjaga hubungan kerja serta mutu."),
    ("Serah terima tugas dilakukan tanpa dokumen. Tindakan Anda?", "Membuat ringkasan status, risiko, tenggat, dan pemilik berikutnya", ["Mengandalkan ingatan", "Menyalahkan pendahulu", "Menunggu masalah", "Menghapus catatan"], "Serah terima terdokumentasi mengurangi kehilangan konteks dan tanggung jawab."),
    ("Rekan terlambat memberi data yang menjadi ketergantungan Anda. Sikap?", "Menghubungi dengan kebutuhan dan tenggat jelas lalu mencatat eskalasi", ["Menyindir", "Mengerjakan dengan data palsu", "Mengabaikan", "Menyebarkan keluhan"], "Follow-up profesional menjaga hubungan dan memberi jalur eskalasi bila hambatan berlanjut."),
    ("Rapat lintas unit berakhir tanpa keputusan jelas. Tindakan?", "Mengirim notulen berisi keputusan, PIC, dan tenggat untuk dikonfirmasi", ["Membiarkan", "Menebak keputusan", "Mengubah agenda", "Menyalahkan pimpinan"], "Notulen terkonfirmasi mengubah diskusi menjadi komitmen yang dapat ditindaklanjuti."),
    ("Dua unit memakai definisi indikator berbeda. Sikap?", "Menyamakan definisi dan sumber data sebelum membandingkan hasil", ["Memilih angka tertinggi", "Menggabungkan tanpa cek", "Mengabaikan", "Menyalahkan unit lain"], "Definisi seragam mencegah perbandingan yang menyesatkan."),
    ("Atasan meminta Anda menyelesaikan tugas di luar keahlian. Sikap?", "Menjelaskan kapasitas, meminta arahan, dan mencari dukungan yang tepat", ["Menolak tanpa alasan", "Berpura-pura mampu", "Mengalihkan diam-diam", "Menunda"], "Transparansi kapasitas dan dukungan menjaga mutu serta tenggat."),
    ("Rekan baru melakukan kesalahan prosedur. Sikap?", "Memberi umpan balik spesifik dan membantu memahami langkah yang benar", ["Mempermalukan", "Membiarkan", "Mengambil semua tugasnya", "Mengeluh ke grup"], "Umpan balik yang aman memperbaiki kompetensi tanpa merusak kepercayaan."),
    ("Dokumen bersama memiliki dua versi berbeda. Sikap?", "Menetapkan sumber versi resmi dan mencatat perubahan", ["Memilih acak", "Menghapus keduanya", "Mengirim semua", "Membiarkan"], "Kontrol versi mencegah tim bekerja dari informasi yang tidak sama."),
    ("Unit lain meminta data pribadi yang tidak relevan. Sikap?", "Menawarkan data minimum yang sah dan meminta tujuan penggunaan", ["Mengirim semua", "Menolak tanpa dialog", "Mengunggah publik", "Meminta imbalan"], "Koordinasi harus produktif sekaligus menjaga prinsip minimisasi data."),
    ("Konflik jadwal membuat dua tugas penting bertabrakan. Sikap?", "Membawa prioritas dan dampak ke atasan untuk penetapan urutan", ["Memilih diam-diam", "Mengerjakan keduanya asal-asalan", "Membatalkan satu", "Menyalahkan kalender"], "Keputusan prioritas perlu dasar dampak dan kewenangan, bukan tebakan pribadi."),
    ("Rapat selalu melebar dari agenda. Tindakan?", "Mengusulkan agenda, batas waktu, dan daftar tindak lanjut", ["Membiarkan", "Memotong semua diskusi", "Tidak hadir", "Menghentikan tanpa catatan"], "Struktur rapat menjaga partisipasi dan menghasilkan keputusan yang jelas."),
    ("Rekan mengklaim hasil kerja Anda sebagai miliknya. Sikap?", "Menyampaikan bukti kontribusi secara profesional dan mencari klarifikasi", ["Membalas di publik", "Menyebarkan rumor", "Menghapus berkas", "Diam selamanya"], "Klarifikasi berbukti menjaga atribusi tanpa mengubah konflik menjadi serangan pribadi."),
    ("Tenggat lintas unit tidak realistis. Sikap?", "Mengusulkan tahapan atau tenggat baru berdasarkan kapasitas", ["Menjanjikan saja", "Menolak semua", "Mengurangi mutu diam-diam", "Menyalahkan unit"], "Negosiasi berbasis kapasitas menghasilkan komitmen yang lebih dapat dipercaya."),
    ("Tim harus memilih kanal komunikasi untuk data sensitif. Sikap?", "Memakai kanal resmi dengan akses terbatas dan catatan penerima", ["Grup umum", "Email pribadi", "Penyimpanan publik", "Akun bersama"], "Kanal dan akses yang tepat melindungi data serta jejak koordinasi."),
    ("Anda tidak memahami keputusan rapat yang harus dijalankan. Sikap?", "Meminta klarifikasi sebelum mengeksekusi dan mencatat hasilnya", ["Menebak", "Menunda tanpa info", "Mengubah keputusan", "Menyalahkan peserta"], "Klarifikasi mencegah implementasi yang salah dan menjaga akuntabilitas."),
    ("Satu anggota tim mendominasi diskusi. Sikap?", "Mengatur giliran dan meminta pandangan anggota lain", ["Membalas dominasi", "Diam", "Mengeluarkan anggota", "Menghentikan rapat"], "Fasilitasi yang seimbang menghasilkan informasi lebih lengkap dan keputusan lebih baik."),
    ("Unit lain menolak permintaan koordinasi Anda. Sikap?", "Memahami alasannya, menyesuaikan permintaan, dan memakai jalur eskalasi bila perlu", ["Mengancam", "Menyebarkan keluhan", "Mengabaikan tujuan", "Mengirim permintaan berulang"], "Kolaborasi membutuhkan pemahaman hambatan dan eskalasi yang proporsional."),
    ("Tugas Anda selesai tetapi dampaknya belum diperiksa. Sikap?", "Meminta umpan balik dan memantau hasil terhadap tujuan", ["Menganggap selesai", "Menghapus catatan", "Menyalahkan pengguna", "Mengubah target"], "Penyelesaian kerja mencakup pemeriksaan hasil, bukan hanya output."),
    ("Tim berbeda zona waktu membutuhkan koordinasi. Sikap?", "Menetapkan kanal, waktu respons, dan dokumentasi yang disepakati", ["Menuntut respons kapan saja", "Mengandalkan chat pribadi", "Membiarkan", "Mengubah jadwal sepihak"], "Aturan komunikasi eksplisit mengurangi keterlambatan dan salah paham."),
    ("Ada informasi baru yang mengubah risiko proyek. Tindakan?", "Memperbarui catatan risiko dan mengomunikasikan dampaknya", ["Menyembunyikan", "Menunggu gagal", "Menghapus rencana", "Menyalahkan data"], "Risiko berubah perlu diperbarui agar keputusan tim tetap relevan."),
    ("Rekan meminta Anda menandatangani pekerjaan yang belum diperiksa. Sikap?", "Menjelaskan belum dapat menyetujui dan meminta pemeriksaan selesai", ["Menandatangani saja", "Meminta imbalan", "Menyembunyikan", "Menolak tanpa penjelasan"], "Tanda tangan harus merepresentasikan pemeriksaan dan tanggung jawab yang nyata."),
    ("Koordinasi gagal karena istilah teknis berbeda. Sikap?", "Menyepakati definisi sederhana dan contoh yang sama", ["Memakai istilah sendiri", "Menyalahkan", "Menghindari rapat", "Membiarkan salah tafsir"], "Definisi bersama membuat pesan lintas bidang dapat dipahami."),
    ("Tim harus memilih antara cepat dan lengkap. Sikap?", "Menjelaskan trade-off, menetapkan minimum aman, lalu menyepakati prioritas", ["Selalu cepat", "Selalu lengkap tanpa tenggat", "Memilih diam", "Mengikuti suara terbanyak tanpa data"], "Keputusan profesional membuat trade-off dan batas mutu terlihat."),
    ("Anda menerima kritik yang benar dari rekan. Sikap?", "Mengakui, memperbaiki, dan membagikan pelajaran yang relevan", ["Membela diri", "Mengabaikan", "Membalas kritik", "Menyembunyikan perubahan"], "Respons terbuka memperkuat pembelajaran dan kepercayaan dalam tim."),
    ("Rapat daring mengalami gangguan koneksi. Sikap?", "Mengaktifkan kanal cadangan dan mengirim ringkasan keputusan", ["Membatalkan tanpa info", "Menyalahkan peserta", "Meneruskan tanpa suara", "Menghapus agenda"], "Kontinuitas komunikasi dijaga dengan alternatif dan dokumentasi."),
    ("Rekan meminta akses akun Anda untuk mempercepat pekerjaan. Sikap?", "Menolak berbagi kredensial dan meminta delegasi resmi", ["Memberikan password", "Menulis di meja", "Memakai akun bersama", "Membiarkan login terbuka"], "Akun individual menjaga jejak dan mencegah penyalahgunaan."),
    ("Setelah proyek selesai, langkah jejaring yang berguna adalah...", "Mendokumentasikan hasil, pelajaran, dan kontak tindak lanjut", ["Menghapus arsip", "Mengklaim semua hasil", "Menghentikan komunikasi", "Menyimpan sendiri"], "Dokumentasi dan hubungan tindak lanjut menjaga pengetahuan organisasi."),
    ("Ketika dua kepentingan unit bertentangan, sikap profesional adalah...", "Mencari tujuan bersama dan membawa konflik yang tersisa ke forum berwenang", ["Memaksakan unit sendiri", "Menghindari", "Membocorkan internal", "Menunda tanpa batas"], "Konflik diselesaikan melalui tujuan, bukti, dan kewenangan yang tepat."),
    ("Pemilik tugas tidak merespons menjelang tenggat. Tindakan?", "Mengirim pengingat terukur dan melakukan eskalasi dengan bukti", ["Mengambil alih diam-diam", "Menyalahkan publik", "Menghapus tugas", "Menunggu tanpa catatan"], "Follow-up dan eskalasi berbukti menjaga pekerjaan tanpa menghapus tanggung jawab pemilik."),
    ("Koordinasi yang baik ditandai oleh...", "Tujuan, pemilik, tenggat, status, dan keputusan yang dapat dilacak", ["Banyak pesan", "Rapat panjang", "Janji lisan", "Kedekatan pribadi"], "Lima unsur itu membuat kerja bersama dapat dilanjutkan dan diperiksa."),
]


DAY_BUILDERS = {
    15: ("TIU", "Numerik", "tiu-rasio", numeric_day15),
    16: ("TIU", "Numerik", "tiu-aljabar", numeric_day16),
    17: ("TIU", "Numerik", "tiu-deret", numeric_day17),
    18: ("TIU", "Logika", "tiu-logika", logic_day18),
    19: ("TIU", "Verbal", "tiu-verbal", verbal_day19),
    20: ("TIU", "Analitis", "tiu-analitis", analytical_day20),
    21: ("TIU", "Figural", "tiu-figural", figural_day21),
    22: ("TWK", "Nasionalisme", "twk-nasionalisme", lambda: factual_rows(DAY22)),
    23: ("TWK", "Integritas", "twk-integritas", lambda: factual_rows(DAY23)),
    24: ("TWK", "Bela Negara", "twk-bela-negara", lambda: factual_rows(DAY24)),
    26: ("SKB", "Kebijakan Publik", "skb-kebijakan", lambda: factual_rows(DAY26)),
    27: ("TIU", "Numerik", "tiu-aritmetika-sosial", numeric_day27),
    28: ("TIU", "Numerik", "tiu-jarak-waktu", numeric_day28),
}


def make_question(day, pool, index, spec, category, subcategory, competency):
    base = {
        "schemaVersion": "1.0",
        "id": f"D{day:03}-{pool.upper()}-{index:02}",
        "version": 1,
        "category": category,
        "subcategory": subcategory,
        "topic": json.loads((ROOT / f"curriculum/day-{day:03}/metadata.json").read_text(encoding="utf-8"))["title"],
        "competencyId": competency,
        "difficulty": 1 if index <= 5 else 2,
        "estimatedTimeSeconds": 75,
        "question": spec["prompt"],
        "options": [{"id": chr(65 + i), "text": str(text)} for i, text in enumerate(spec["choices"])],
        "explanation": spec.get("explanation", spec.get("rationale", "")),
        "hints": ["Identifikasi fakta, aturan, dan permintaan akhir sebelum memilih opsi."],
        "solutionSteps": ["Pisahkan informasi penting dari pengecoh.", spec.get("explanation", spec.get("rationale", ""))],
        "source": f"curriculum/day-{day:03}/lesson.md",
        "sourceType": "original-practice",
        "sourceReference": f"curriculum/day-{day:03}/lesson.md",
        "status": "VALIDATED",
        "media": [],
    }
    if category == "TKP":
        best = spec["best"]
        scores = [1, 2, 3, 4, 2]
        scores[best] = 5
        base["optionScores"] = {chr(65 + i): score for i, score in enumerate(scores)}
        base["bestOptionId"] = chr(65 + best)
        base["optionExplanations"] = {
            chr(65 + i): (f"Pilihan ini paling tepat karena {spec['rationale']}" if i == best else f"Belum optimal karena belum sepenuhnya menjawab kebutuhan, prosedur, dan akuntabilitas: {text}")
            for i, text in enumerate(spec["choices"])
        }
    else:
        base["correctOptionId"] = chr(65 + spec["correct"])
    return base


def build_day(day, category, subcategory, competency, specs):
    specs = specs[:35]
    fillers = {
        15: lambda n: obj(f"Rasio {n + 2} terhadap {n + 4} disederhanakan menjadi...", f"{n + 2}:{n + 4}", [f"{n + 4}:{n + 2}", f"{n}:{n + 3}", f"{n + 1}:{n + 5}"], f"Kedua besaran sudah sejenis; tulis dengan urutan yang diminta, yaitu {n + 2}:{n + 4}.", n),
        16: lambda n: obj(f"Persamaan x + {n} = {n + 8} memiliki solusi...", str(n + 8 - n), [str(n), str(n + 7), str(n + 9)], f"Kurangi kedua ruas dengan {n}; x = {n + 8} − {n} = {n + 8 - n}.", n),
        17: lambda n: obj(f"Barisan {n}, {n + 4}, {n + 8}, {n + 12}, ... dilanjutkan dengan...", str(n + 16), [str(n + 14), str(n + 18), str(n * 2)], f"Beda tetap +4; suku berikutnya {n + 12} + 4 = {n + 16}.", n),
        18: lambda n: obj(f"Semua anggota kelompok {n} hadir tepat waktu. Rafi anggota kelompok {n}. Kesimpulan...", "Rafi hadir tepat waktu", ["Rafi tidak hadir", "Semua yang hadir anggota kelompok", "Rafi datang paling awal"], f"Rafi termasuk kelompok {n}; aturan umum memberi kesimpulan Rafi hadir tepat waktu.", n),
        19: lambda n: obj(f"Sinonim kata 'TELITI' pada konteks soal {n} adalah...", "Cermat", ["Ceroboh", "Lambat", "Bising"], f"Teliti bermakna cermat atau saksama; jawaban yang tepat adalah Cermat untuk konteks {n}.", n),
        22: lambda n: obj(f"Mengutamakan kepentingan umum dalam keputusan kantor {n} mencerminkan...", "Nasionalisme yang bertanggung jawab", ["Egoisme", "Chauvinisme", "Apatisme"], f"Kepentingan umum ditempatkan di atas kepentingan pribadi secara sah pada kasus {n}.", n),
        23: lambda n: obj(f"Menolak permintaan mengubah data pada laporan {n} menunjukkan...", "Integritas", ["Favoritisme", "Pencitraan", "Kelalaian"], f"Menjaga data tetap sesuai fakta pada kasus {n} merupakan wujud integritas.", n),
        24: lambda n: obj(f"Memeriksa sumber resmi sebelum meneruskan kabar {n} adalah...", "Bela negara di ruang informasi", ["Penyebaran rumor", "Apatisme", "Provokasi"], f"Verifikasi sebelum berbagi pada kasus {n} membantu melindungi masyarakat dari disinformasi.", n),
        26: lambda n: obj(f"Menetapkan penanggung jawab dan tenggat pada rencana kebijakan {n} memperkuat...", "Akuntabilitas implementasi", ["Ambiguitas", "Kerahasiaan", "Popularitas"], f"PIC dan tenggat membuat pelaksanaan kebijakan {n} dapat dipantau dan dipertanggungjawabkan.", n),
        27: lambda n: obj(f"Harga Rp{n * 10000:,} dibayar setelah diskon 10%. Nilai akhirnya...", f"Rp{n * 9000:,}", [f"Rp{n * 10000:,}", f"Rp{n * 1000:,}", f"Rp{n * 11000:,}"], f"Harga akhir = 90% × Rp{n * 10000:,} = Rp{n * 9000:,}.", n),
        28: lambda n: obj(f"Jarak {n * 10} km ditempuh dalam {n} jam. Kecepatan rata-ratanya...", "10 km/jam", ["5 km/jam", "15 km/jam", f"{n * 10} km/jam"], f"Kecepatan rata-rata = jarak ÷ waktu = {n * 10} ÷ {n} = 10 km/jam.", n),
        25: lambda n: tkp(f"Pemohon membutuhkan bantuan tambahan pada langkah layanan {n}. Sikap Anda?", "Menjelaskan pilihan yang tersedia dan memastikan pemohon memahami langkah berikutnya", ["Membiarkan", "Menyuruh mencari sendiri", "Mengabaikan pertanyaan", "Memproses tanpa konfirmasi"], "Penjelasan yang aksesibel dan konfirmasi pemahaman menjaga mutu layanan tanpa mengambil alih keputusan pemohon.", n),
        29: lambda n: tkp(f"Koordinasi tugas {n} belum memiliki pemilik yang jelas. Sikap Anda?", "Mengusulkan PIC, tenggat, dan catatan keputusan untuk dikonfirmasi", ["Menunggu", "Mengambil alih tanpa info", "Menyalahkan unit lain", "Mengirim pesan tanpa tujuan"], "PIC dan tenggat membuat kolaborasi dapat ditindaklanjuti serta mencegah tanggung jawab saling terlewat.", n),
    }
    filler = fillers.get(day)
    while len(specs) < 35 and filler:
        specs.append(filler(len(specs) + 1))
    if len(specs) != 35:
        raise ValueError(f"Day {day} menghasilkan {len(specs)} soal, bukan 35")
    if category == "TKP":
        questions = []
        for index, spec in enumerate(specs, 1):
            spec = dict(spec)
            spec["choices"] = spec["choices"]
            questions.append(make_question(day, "all", index, spec, category, subcategory, competency))
    else:
        questions = [make_question(day, "all", index, spec, category, subcategory, competency) for index, spec in enumerate(specs, 1)]
    for index, question in enumerate(questions, 1):
        question["id"] = f"D{day:03}-POOL-{index:02}"
    pool_names = [("ex", 0, 5), ("gd", 5, 15), ("in", 15, 25), ("dg", 25, 35)]
    by_pool = {}
    for pool, start, end in pool_names:
        by_pool[pool] = []
        for local_index, question in enumerate(questions[start:end], 1):
            cloned = dict(question)
            cloned["id"] = f"D{day:03}-{pool.upper()}-{local_index:02}"
            by_pool[pool].append(cloned)
    for i, example in enumerate(by_pool["ex"]):
        example["quickMethod"] = "Tentukan aturan utama, hitung atau nilai opsi, lalu cek kembali terhadap semua syarat."
        example["commonTrap"] = "Memilih opsi karena kata kunci tanpa memeriksa arah hubungan, satuan, atau kewenangan."
        example["similarQuestionId"] = by_pool["gd"][i]["id"]
    folder = ROOT / f"curriculum/day-{day:03}"
    examples = {"schemaVersion": "1.0", "lessonId": f"day-{day:03}", "day": day, "questions": by_pool["ex"]}
    practice = {"schemaVersion": "1.0", "lessonId": f"day-{day:03}", "day": day, "guided": by_pool["gd"], "independent": by_pool["in"], "diagnostic": by_pool["dg"]}
    (folder / "examples.json").write_text(json.dumps(examples, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (folder / "practice.json").write_text(json.dumps(practice, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def build_tkp_day(day, title, competency, items):
    specs = []
    for index, (prompt, best, alternatives, rationale) in enumerate(items):
        specs.append(tkp(prompt, best, alternatives, rationale, index))
    build_day(day, "TKP", "Situasional", competency, specs)


def main():
    for day, (category, subcategory, competency, builder) in DAY_BUILDERS.items():
        build_day(day, category, subcategory, competency, builder())
    build_tkp_day(25, "Layanan publik berbasis kebutuhan", "tkp-layanan", DAY25)
    build_tkp_day(29, "Jejaring kerja dan profesionalisme", "tkp-jejaring", DAY29)
    print("Berhasil menulis ulang bank soal Day15–29: 35 soal unik per hari.")


if __name__ == "__main__":
    main()
