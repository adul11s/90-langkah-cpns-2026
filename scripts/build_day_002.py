"""Publish the hand-authored Day 2 arithmetic questions to the content format."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "curriculum/day-002"
SOURCE = "curriculum/day-002/lesson.md"

# prompt, four choices, correct choice index, worked steps
EXAMPLES = [
    ("Saldo awal 4 unit, lalu 7 unit keluar. Berapa saldo akhir?", [3, -3, 11, -11], 1,
     ["Diketahui saldo awal 4 dan perubahan keluar 7.", "Modelkan 4 − 7.", "Pada garis bilangan bergerak 7 langkah ke kiri dari 4 dan tiba di −3."]),
    ("Ada 4 map yang masing-masing berisi 6 lembar. Berapa seluruh lembar?", [10, 18, 24, 30], 2,
     ["Diketahui 4 kelompok sama besar, masing-masing 6.", "Gunakan 4 × 6.", "Hasilnya 24 lembar."]),
    ("Hitung 18 − 6 ÷ 3.", [4, 12, 16, 6], 2,
     ["Selesaikan pembagian sebelum pengurangan.", "6 ÷ 3 = 2.", "18 − 2 = 16."]),
    ("Hitung 24 ÷ 3 × 2.", [4, 12, 16, 18], 2,
     ["Bagi dan kali setara tingkat.", "Kerjakan dari kiri: 24 ÷ 3 = 8.", "Kemudian 8 × 2 = 16."]),
    ("Tiga kotak masing-masing berisi 8 pensil. Lima pensil dibagikan. Berapa sisa?", [11, 19, 24, 29], 1,
     ["Jumlah awal 3 × 8 = 24 pensil.", "Lima pensil keluar, jadi gunakan pengurangan.", "24 − 5 = 19 pensil."]),
]

GUIDED = [
    ("Mulai di −2 pada garis bilangan dan maju 6 langkah. Di angka berapa berhenti?", [-8, -4, 4, 8], 2, ["Mulai −2, tambah 6.", "−2 + 6 = 4."]),
    ("Ada 35 kartu dibagi rata kepada 5 peserta. Berapa kartu per peserta?", [5, 6, 7, 8], 2, ["Modelkan 35 ÷ 5.", "Hasilnya 7 kartu."]),
    ("Hitung 20 − 4 × 3.", [8, 12, 48, 16], 0, ["Kerjakan 4 × 3 = 12.", "20 − 12 = 8."]),
    ("Hitung (20 − 4) × 3.", [8, 36, 48, 60], 2, ["Kurung dahulu: 20 − 4 = 16.", "16 × 3 = 48."]),
    ("Saldo −5 bertambah 8 unit. Berapa sekarang?", [-13, -3, 3, 13], 2, ["Mulai −5, maju 8.", "Hasilnya 3."]),
    ("Empat rak memuat 7 buku per rak, lalu 9 buku dipinjam. Berapa buku tersisa?", [15, 19, 28, 37], 1, ["Jumlah awal 4 × 7 = 28.", "Kurangi 9 menjadi 19."]),
    ("Hitung 36 ÷ 6 + 4.", [6, 10, 12, 36], 1, ["36 ÷ 6 = 6.", "6 + 4 = 10."]),
    ("Hitung 15 − 9 + 2.", [4, 8, 22, 26], 1, ["Kurang dan tambah setingkat dari kiri.", "15 − 9 + 2 = 6 + 2 = 8."]),
    ("Hitung 4 − (−2).", [-6, -2, 2, 6], 3, ["Mengurangi negatif berarti bergerak ke kanan.", "4 + 2 = 6."]),
    ("Sebanyak 17 berkas hendak dimasukkan ke map berkapasitas 5. Berapa map minimal agar semua tertampung?", [3, 4, 5, 12], 1, ["Tiga map memuat 15 berkas.", "Dua berkas sisa membutuhkan map keempat."]),
]

INDEPENDENT = [
    ("Hitung −7 + 12.", [-19, -5, 5, 19], 2, ["Mulai −7 dan maju 12 langkah.", "Hasilnya 5."]),
    ("Hitung 9 × 8 − 11.", [53, 61, 72, 83], 1, ["9 × 8 = 72.", "72 − 11 = 61."]),
    ("Hitung 45 ÷ 5 × 3.", [3, 15, 27, 75], 2, ["45 ÷ 5 = 9.", "9 × 3 = 27."]),
    ("Hitung 30 − (8 + 7).", [15, 29, 45, 51], 0, ["8 + 7 = 15.", "30 − 15 = 15."]),
    ("Dua petugas menyiapkan masing-masing 14 map. Enam map dikirim. Berapa map tersisa?", [8, 22, 28, 34], 1, ["2 × 14 = 28.", "28 − 6 = 22 map."]),
    ("Hitung 6 × (5 − 2) + 4.", [10, 18, 22, 34], 2, ["5 − 2 = 3.", "6 × 3 + 4 = 22."]),
    ("Hitung 48 ÷ (4 + 2).", [6, 8, 12, 16], 1, ["4 + 2 = 6.", "48 ÷ 6 = 8."]),
    ("Suhu −4 naik 9 derajat lalu turun 3 derajat. Berapa suhu akhir?", [-16, 2, 8, 16], 1, ["−4 + 9 = 5.", "5 − 3 = 2 derajat."]),
    ("Hitung 100 − 18 ÷ 3 × 2.", [54, 88, 94, 164], 1, ["18 ÷ 3 × 2 = 12.", "100 − 12 = 88."]),
    ("Ada 23 kursi. Setiap meja memerlukan 4 kursi. Berapa meja lengkap yang dapat disiapkan?", [4, 5, 6, 7], 1, ["23 ÷ 4 = 5 sisa 3.", "Hanya 5 meja yang lengkap."]),
]

EVALUATION = [
    ("Hitung 7 + 3 × 4.", [19, 40, 28, 16], 0, ["3 × 4 = 12.", "7 + 12 = 19."]),
    ("Hitung (7 + 3) × 4.", [19, 28, 40, 43], 2, ["7 + 3 = 10.", "10 × 4 = 40."]),
    ("Hitung −9 + 14.", [-23, -5, 5, 23], 2, ["Mulai −9 dan bergerak 14 langkah ke kanan.", "Hasilnya 5."]),
    ("Hitung 5 − (−6).", [-11, -1, 1, 11], 3, ["Mengurangi negatif sama dengan menambah.", "5 + 6 = 11."]),
    ("Hitung 63 ÷ 7 + 9.", [9, 16, 18, 72], 2, ["63 ÷ 7 = 9.", "9 + 9 = 18."]),
    ("Hitung 32 ÷ 4 × 5.", [1, 8, 40, 160], 2, ["32 ÷ 4 = 8.", "8 × 5 = 40."]),
    ("Hitung 50 − 6 × 7.", [8, 14, 44, 308], 0, ["6 × 7 = 42.", "50 − 42 = 8."]),
    ("Hitung (50 − 6) ÷ 4.", [8, 11, 14, 44], 1, ["50 − 6 = 44.", "44 ÷ 4 = 11."]),
    ("Ada lima kotak berisi 9 pensil per kotak. Tiga pensil rusak. Berapa pensil baik?", [12, 42, 45, 48], 1, ["5 × 9 = 45.", "45 − 3 = 42 pensil."]),
    ("Sebanyak 29 kartu dibagi ke kelompok berisi 6. Berapa kelompok lengkap?", [4, 5, 6, 23], 0, ["29 ÷ 6 = 4 sisa 5.", "Empat kelompok lengkap."]),
    ("Sebanyak 29 kartu harus masuk wadah berkapasitas 6. Berapa wadah minimal?", [4, 5, 6, 23], 1, ["Empat wadah memuat 24 kartu.", "Lima kartu sisanya memerlukan wadah kelima."]),
    ("Hitung 81 ÷ 9 − 4.", [5, 9, 13, 17], 0, ["81 ÷ 9 = 9.", "9 − 4 = 5."]),
    ("Hitung 12 − 5 + 9.", [-2, 7, 16, 26], 2, ["12 − 5 = 7.", "7 + 9 = 16."]),
    ("Saldo awal −8, masuk 11, lalu keluar 6. Berapa saldo akhir?", [-25, -3, 3, 9], 1, ["−8 + 11 = 3.", "3 − 6 = −3."]),
    ("Ada 72 berkas dibagi rata ke 8 map, lalu tiap map ditambah 2. Berapa isi satu map sekarang?", [7, 9, 11, 18], 2, ["72 ÷ 8 = 9.", "9 + 2 = 11 berkas per map."]),
]


def question(pool, index, record):
    prompt, choices, correct, steps = record
    result = {
        "schemaVersion": "1.0", "id": f"D002-{pool.upper()}-{index:02}",
        "version": 1, "category": "TIU", "subcategory": "Numerik",
        "topic": "Operasi hitung dasar", "competencyId": "tiu-hitung",
        "difficulty": 1 if index <= 5 else 2, "question": prompt,
        "options": [{"id": label, "text": str(value)}
                    for label, value in zip("ABCD", choices)],
        "correctOptionId": "ABCD"[correct],
        "explanation": steps[-1], "solutionSteps": steps,
        "estimatedTimeSeconds": 60, "sourceType": "original-practice",
        "sourceReference": SOURCE, "media": [], "status": "VALIDATED",
    }
    if pool in ("examples", "guided"):
        result["hints"] = ["Tentukan hal yang ditanya dan satuannya.",
                           "Gunakan urutan operasi atau garis bilangan sebelum memilih opsi."]
    if pool == "examples":
        result.update(quickMethod=steps[0], commonTrap="Mengabaikan tanda atau urutan operasi.",
                      similarQuestionId=f"D002-GUIDED-{[5, 6, 3, 7, 6][index - 1]:02}")
    return result


def save(name, data):
    (FOLDER / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n",
                                encoding="utf-8")


def main():
    all_records = EXAMPLES + GUIDED + INDEPENDENT + EVALUATION
    prompts = [item[0].casefold() for item in all_records]
    assert len(prompts) == len(set(prompts)), "Soal harus unik"
    for prompt, choices, correct, steps in all_records:
        assert len(set(choices)) == 4 and 0 <= correct < 4 and len(steps) >= 2, prompt
    save("examples.json", {"schemaVersion": "1.0", "lessonId": "day-002",
                            "questions": [question("examples", n, row) for n, row in enumerate(EXAMPLES, 1)]})
    save("practice.json", {"schemaVersion": "1.0", "lessonId": "day-002",
                            "guided": [question("guided", n, row) for n, row in enumerate(GUIDED, 1)],
                            "independent": [question("independent", n, row) for n, row in enumerate(INDEPENDENT, 1)],
                            "diagnostic": [question("diagnostic", n, row) for n, row in enumerate(EVALUATION, 1)]})
    save("metadata.json", {
        "schemaVersion": "1.0", "id": "day-002", "day": 2, "version": 1,
        "title": "Operasi hitung dasar", "status": "VALIDATED",
        "prerequisites": ["day-001"], "durationMinutes": 120,
        "competencies": ["tiu-hitung"],
        "questionCounts": {"examples": 5, "guided": 10, "independent": 10, "diagnostic": 15},
        "objectives": ["Jelaskan urutan operasi hitung.", "Gunakan garis bilangan untuk perubahan bertanda.",
                       "Terjemahkan soal cerita menjadi operasi dan satuan."],
        "sources": [{"id": "aritmetika-lokal-day-002", "title": "Materi aritmetika latihan asli Hari 2",
                     "locator": SOURCE, "status": "UNVERIFIED", "url": None, "verifiedOn": None}],
        "flashcards": [
            {"prompt": "Apa langkah pertama pada 20 − 4 × 3?", "answer": "Hitung 4 × 3 dahulu."},
            {"prompt": "Bagaimana menghitung 24 ÷ 3 × 2?", "answer": "Dari kiri ke kanan: 8 × 2 = 16."},
            {"prompt": "Apa arti −3 + 5 di garis bilangan?", "answer": "Dari −3 maju 5 langkah ke kanan hingga 2."},
            {"prompt": "Bagaimana memeriksa hasil pembagian?", "answer": "Kalikan hasil dengan pembagi dan periksa sisa."},
            {"prompt": "Kapan perlu membulatkan jumlah wadah ke atas?", "answer": "Saat semua benda harus tertampung dan pembagian bersisa."},
        ],
        "reviewOffsetsDays": [1, 3, 7, 14, 30],
    })


if __name__ == "__main__":
    main()
