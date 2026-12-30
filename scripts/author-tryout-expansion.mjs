/**
 * Menambah snapshot editorial sampai katalog tryout memiliki 15 set.
 *
 * Bank ini original-practice: tidak mengklaim sebagai kisi-kisi resmi dan
 * tidak memuat ambang kelulusan. Variasi konteks dan parameter dibuat
 * deterministik agar setiap set memiliki ID/stem unik dan dapat direview.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");
const OUT_DIR = join(REPO_ROOT, "curriculum", "tryouts", "sets");
const BLUEPRINT = { TWK: 30, TIU: 35, TKP: 45 };
const LETTERS = ["A", "B", "C", "D"];
const TKP_LETTERS = ["A", "B", "C", "D", "E"];

// Ditarik dari katalog (DRAFT): hanya 10 tema TWK, 7 pola TIU, dan 15 tema TKP
// yang diulang dengan kalimat tempelan. L3-S02 dan L4-S02 diganti set baru oleh
// scripts/build-tryouts-2026.mjs.
const SET_PLAN = [[3, 3], [4, 3], [5, 2], [5, 3], [5, 4]];

const CONTEXTS = [
  "layanan administrasi di kota pesisir",
  "pusat layanan terpadu di wilayah pegunungan",
  "program digitalisasi kantor kecamatan",
  "layanan bantuan sosial tingkat kabupaten",
  "forum warga di kawasan perbatasan",
  "unit pelayanan pendidikan daerah",
  "posko layanan setelah bencana",
];

const SET_FOCI = {
  3: { 2: "ketepatan verifikasi", 3: "pemulihan layanan" },
  4: { 2: "koordinasi lintas unit", 3: "pengendalian kualitas" },
  5: { 2: "risiko layanan", 3: "keputusan berintegritas", 4: "ketahanan sistem" },
};

function setFocus(level, setNumber) {
  return SET_FOCI[level]?.[setNumber] ?? `varian editorial ${setNumber}`;
}

const TWK_THEMES = [
  ["Ketika kepentingan pribadi bertemu kewenangan jabatan, tindakan yang paling berintegritas adalah", "mengungkapkan konflik kepentingan dan mengikuti prosedur", ["menyembunyikannya selama tidak diketahui", "meminta kerabat membantu keputusan", "mengutamakan kepentingan pribadi"], "Pengungkapan konflik memungkinkan keputusan objektif dan dapat diaudit."],
  ["Saat kelompok warga berbeda keyakinan memakai fasilitas bersama, sikap yang sesuai Pancasila adalah", "menyusun jadwal adil melalui musyawarah", ["memberi fasilitas hanya kepada mayoritas", "melarang semua kegiatan", "membiarkan kelompok terkuat menentukan"], "Musyawarah dan aturan setara menjaga toleransi tanpa menghilangkan ketertiban."],
  ["Jika informasi di media sosial berpotensi memecah warga, langkah awal yang tepat adalah", "memeriksa sumber, konteks, dan tanggal sebelum membagikannya", ["membagikan agar semua waspada", "mempercayai judulnya saja", "menyerang akun pengunggah"], "Verifikasi menurunkan risiko disinformasi dan konflik."],
  ["Pembagian bantuan yang berkeadilan seharusnya menggunakan", "kriteria kebutuhan yang transparan dan dapat diperiksa", ["kedekatan dengan petugas", "urutan siapa yang paling dikenal", "keputusan tanpa catatan"], "Kriteria relevan mencegah bantuan berubah menjadi perlakuan istimewa."],
  ["Dalam rapat, pendapat minoritas berbeda dari rancangan awal. Sikap yang tepat adalah", "mendengar alasannya dan mencatat keberatan sebelum keputusan", ["memotong pembicaraan", "menghapus pendapat dari notulen", "menganggap minoritas menghambat"], "Keputusan demokratis tetap menghormati proses dan alasan yang berbeda."],
  ["Bela negara dalam pekerjaan sipil paling nyata melalui", "layanan jujur, disiplin, dan melindungi kepentingan publik", ["membela instansi dalam semua keadaan", "menolak kritik masyarakat", "menyebarkan kabar yang belum dicek"], "Pengabdian profesional memperkuat negara melalui layanan yang dipercaya."],
  ["Ketika budaya lokal berbeda dengan budaya pendatang, Bhinneka Tunggal Ika mendorong", "kerja sama dengan tetap menghormati identitas masing-masing", ["penyeragaman budaya", "pengutamaan satu kelompok", "pemisahan kegiatan warga"], "Persatuan tidak sama dengan menghapus perbedaan identitas."],
  ["Pelayanan publik yang nondiskriminatif ditunjukkan dengan", "menerapkan syarat yang sama dan menyediakan akomodasi yang wajar", ["mendahulukan pejabat", "mengubah syarat bagi kerabat", "menolak pemohon yang membutuhkan bantuan"], "Kesetaraan prosedur dapat berjalan bersama akses yang inklusif."],
  ["Kritik terhadap kebijakan sebaiknya disampaikan dengan", "fakta, alasan, dan usulan perbaikan tanpa menyerang pribadi", ["tuduhan tanpa bukti", "penghinaan di ruang publik", "ancaman agar segera dituruti"], "Kebebasan berpendapat tetap menghormati martabat dan hak pihak lain."],
  ["Gotong royong dalam penanganan masalah lingkungan berarti", "berbagi peran sukarela dengan tanggung jawab yang jelas", ["menunggu satu pihak bekerja", "memaksa warga tertentu", "mengumpulkan bantuan tanpa laporan"], "Gotong royong membutuhkan partisipasi dan akuntabilitas bersama."],
];

const TWK_SITUATIONS = [
  "ketua tim membagi pekerjaan", "warga mengajukan keberatan", "petugas menyusun prioritas", "komunitas memilih program", "pegawai memeriksa dokumen",
  "panitia mengelola bantuan", "sekolah menyusun aturan", "unit mengumumkan hasil", "forum mengevaluasi layanan", "kelompok menyelesaikan konflik",
  "pimpinan meminta rekomendasi", "warga menggunakan kanal digital", "petugas menerima laporan", "tim menghadapi tenggat", "organisasi memperbarui prosedur",
];

function rotatedOptions(correct, distractors, shift, letters = LETTERS) {
  const values = [correct, ...distractors];
  const ordered = values.map((_, index) => values[(index + shift) % values.length]);
  return { ordered, correctId: letters[ordered.indexOf(correct)] };
}

function uniqueDistractors(correct, candidates) {
  const seen = new Set([String(correct)]);
  const result = [];
  for (const candidate of candidates) {
    const value = String(candidate);
    if (seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }
  let offset = 1;
  while (result.length < 3) {
    const fallback = String(Number(correct) + offset * 7);
    offset += 1;
    if (seen.has(fallback)) continue;
    seen.add(fallback);
    result.push(fallback);
  }
  return result;
}

function baseQuestion({ id, sourceQuestionId, category, subcategory, competencyId, difficulty, question, options, correctOptionId, explanation, estimatedTimeSeconds }) {
  return {
    schemaVersion: "1.0", id, sourceQuestionId, version: 1, category, subcategory, competencyId, difficulty,
    question, options, ...(correctOptionId ? { correctOptionId } : {}), explanation,
    solutionSteps: [explanation], estimatedTimeSeconds, sourceType: "original-practice",
    sourceReference: "editorial-bank-expansion", media: [], status: "VALIDATED",
  };
}

function makeTwk(level, setNumber, index) {
  const theme = TWK_THEMES[index % TWK_THEMES.length];
  const situation = TWK_SITUATIONS[(index + setNumber * 2) % TWK_SITUATIONS.length];
  const difficultyFrame = level === 3 ? "latihan fondasi" : level === 4 ? "latihan analisis" : "latihan analisis kompleks";
  const { ordered, correctId } = rotatedOptions(theme[1], theme[2], (index + setNumber) % 4);
  const id = `TRY-L${level}-S${String(setNumber).padStart(2, "0")}-TWK-${String(index + 1).padStart(2, "0")}`;
  return baseQuestion({
    id, sourceQuestionId: `editorial-expansion-l${level}-s${setNumber}-twk-${index + 1}`,
    category: "TWK", subcategory: "Wawasan kebangsaan", competencyId: "twk-nilai-kebangsaan", difficulty: level,
    question: `${theme[0]} Dalam ${difficultyFrame} dengan fokus ${setFocus(level, setNumber)} pada konteks ${CONTEXTS[(setNumber + index) % CONTEXTS.length]}, saat ${situation}, pilihan Anda adalah`,
    options: ordered.map((text, optionIndex) => ({ id: LETTERS[optionIndex], text })), correctOptionId: correctId,
    explanation: `Kunci ${correctId} — ${theme[3]}`, estimatedTimeSeconds: level >= 5 ? 105 : 90,
  });
}

function makeTiu(level, setNumber, index) {
  const cycle = Math.floor(index / 7);
  const scale = level * 3 + setNumber;
  const difficultyFrame = level === 3 ? "tingkat dasar" : level === 4 ? "tingkat analisis" : "tingkat analisis kompleks";
  let question;
  let correct;
  let distractors;
  let explanation;
  const type = index % 7;

  if (type === 0) {
    const base = 120 + scale * 10 + Math.floor(index / 7) * 20;
    const percent = 10 + (setNumber + index) % 4 * 5;
    const value = base * percent / 100;
    question = `${percent}% dari ${base} adalah`;
    correct = String(value);
    distractors = [String(value + 5), String(value - 5), String(base - value)];
    explanation = `${percent}/100 × ${base} = ${value}.`;
  } else if (type === 1) {
    const a = 2 + ((index + cycle) % 4);
    const b = a + 1 + ((setNumber + index) % 3);
    const unit = 8 + scale + cycle * 2;
    const total = unit * (a + b);
    const value = unit * a;
    question = `Perbandingan A:B = ${a}:${b}. Jika totalnya ${total}, nilai A adalah`;
    correct = String(value);
    distractors = [String(unit * b), String(value + unit), String(value - unit)];
    explanation = `Jumlah bagian ${a + b}; satu bagian ${unit}; A = ${a} × ${unit} = ${value}.`;
  } else if (type === 2) {
    const first = 50 + scale + index * 2;
    const values = [first, first + 6, first + 12, first + 18];
    const value = values.reduce((sum, item) => sum + item, 0) / values.length;
    question = `Rata-rata dari ${values.join(", ")} adalah`;
    correct = String(value);
    distractors = [String(value - 3), String(value + 3), String(value + 6)];
    explanation = `Jumlah ${values.reduce((sum, item) => sum + item, 0)} dibagi 4 = ${value}.`;
  } else if (type === 3) {
    const workers = 4 + ((index + cycle) % 3);
    const days = 12 + (setNumber % 3) * 3 + cycle * 2;
    const newWorkers = workers + 2;
    const value = workers * days / newWorkers;
    const displayValue = Number(value.toFixed(2));
    question = `${workers} pekerja menyelesaikan tugas dalam ${days} hari. Dengan laju sama, ${newWorkers} pekerja memerlukan`;
    correct = `${displayValue} hari`;
    distractors = [`${Number((displayValue + 2).toFixed(2))} hari`, `${Number((displayValue - 1).toFixed(2))} hari`, `${days} hari`];
    explanation = `Beban ${workers} × ${days} = ${workers * days} orang-hari; ${workers * days} ÷ ${newWorkers} = ${displayValue} hari.`;
  } else if (type === 4) {
    const start = 3 + setNumber + index;
    const difference = 4 + (index % 5);
    const value = start + difference * 4;
    question = `Deret ${start}, ${start + difference}, ${start + difference * 2}, ${start + difference * 3}, ... suku berikutnya adalah`;
    correct = String(value);
    distractors = [String(value - 1), String(value + difference), String(value + 2)];
    explanation = `Selisih tetap ${difference}; suku berikutnya ${start + difference * 3} + ${difference} = ${value}.`;
  } else if (type === 5) {
    const x = 4 + ((setNumber + index) % 5);
    const constant = 6 + level;
    const result = x * 3 + constant;
    question = `Jika 3x + ${constant} = ${result}, nilai x adalah`;
    correct = String(x);
    distractors = [String(x - 1), String(x + 1), String(x + 2)];
    explanation = `3x = ${result} − ${constant} = ${result - constant}; x = ${x}.`;
  } else {
    const subject = ["arsip", "permohonan", "laporan", "jadwal", "dokumen"][(setNumber + index) % 5];
    question = `Semua ${subject} terverifikasi memiliki tanda digital. Berkas X adalah ${subject} terverifikasi. Kesimpulannya`;
    correct = "Berkas X memiliki tanda digital";
    distractors = ["Berkas X pasti terbaru", `Semua tanda digital adalah ${subject}`, "Berkas X tidak perlu diperiksa"];
    explanation = `Berkas X termasuk kelompok yang dinyatakan memiliki tanda digital.`;
  }

  distractors = uniqueDistractors(correct, distractors);
  const { ordered, correctId } = rotatedOptions(correct, distractors, (index + setNumber) % 4);
  const id = `TRY-L${level}-S${String(setNumber).padStart(2, "0")}-TIU-${String(index + 1).padStart(2, "0")}`;
  return baseQuestion({
    id, sourceQuestionId: `editorial-expansion-l${level}-s${setNumber}-tiu-${index + 1}`,
    category: "TIU", subcategory: "Numerik dan logika", competencyId: "tiu-penalaran", difficulty: level,
    question: `${question} (konteks ${CONTEXTS[(setNumber + index) % CONTEXTS.length]}, ${difficultyFrame}, fokus ${setFocus(level, setNumber)})`,
    options: ordered.map((text, optionIndex) => ({ id: LETTERS[optionIndex], text })), correctOptionId: correctId,
    explanation: `Kunci ${correctId} — ${explanation}`, estimatedTimeSeconds: level >= 5 ? 105 : 80,
  });
}

export const TKP_THEMES = [
  ["Sistem layanan bermasalah ketika antrean sedang padat.", "mengaktifkan prosedur cadangan, memberi informasi, dan mencatat tindak lanjut", ["menutup layanan tanpa kabar", "menyalahkan pengguna", "menunggu sampai pulih", "mengarang estimasi pulih"], "menjaga layanan tetap berjalan dengan komunikasi yang jujur"],
  ["Pemohon kesulitan memahami istilah dalam surat.", "menjelaskan dengan bahasa sederhana tanpa mengubah makna", ["membacakan cepat", "menyuruh mencari sendiri", "mengubah isi surat", "meminta tanda tangan dahulu"], "memastikan pemohon memahami informasi yang menjadi haknya"],
  ["Rekan meminta Anda mengubah catatan kehadiran.", "menolak dan menjelaskan bahwa catatan harus sesuai fakta", ["membantu sekali ini", "meminta imbalan", "menghapus jejak", "membiarkannya"], "menjaga integritas administrasi"],
  ["Data pribadi warga terkirim ke kanal yang salah.", "mengamankan pesan, mengarahkan ke kanal resmi, dan melaporkan insiden", ["meneruskan ke grup lain", "mengunduh untuk arsip pribadi", "membiarkan", "membalas dengan data lain"], "membatasi penyebaran dan memulihkan keamanan data"],
  ["Dua unit saling menunggu untuk menyelesaikan permohonan.", "menyatukan pihak terkait, merangkum kebutuhan, dan menetapkan pemilik tindak lanjut", ["menyalahkan unit lain", "mengirim warga berulang kali", "menunggu tanpa batas", "mengerjakan di luar kewenangan"], "mendorong koordinasi berbasis peran"],
  ["Pemohon marah karena waktu tunggu melewati informasi awal.", "meminta maaf, memeriksa status, dan memberi estimasi baru yang realistis", ["membalas dengan keras", "mengatakan semua normal", "menutup keluhan", "menyalahkan antrean"], "menggabungkan empati, fakta, dan langkah penyelesaian"],
  ["Anda menemukan angka laporan berbeda dari sumber data.", "menahan pengiriman, memeriksa sumber, dan memberi tahu penanggung jawab", ["mengubah agar cocok", "mengirim tanpa catatan", "menghapus angka berbeda", "menunggu sampai ketahuan"], "mencegah laporan tidak akurat"],
  ["Atasan memberi instruksi lisan yang berbeda dari SOP.", "meminta klarifikasi dan mencatat arahan sebelum melaksanakan", ["memilih yang paling mudah", "menjalankan tanpa catatan", "mengabaikan keduanya", "menceritakan konflik ke publik"], "menjaga kejelasan kewenangan dan jejak keputusan"],
  ["Warga meminta didahulukan karena mengenal pejabat.", "menjelaskan antrean dan ketentuan yang berlaku secara sopan", ["memproses diam-diam", "menolak dengan kasar", "meminta bukti kedekatan", "menyuruh menghubungi pejabat"], "menjaga perlakuan setara"],
  ["Tim mendapat target tinggi sementara pemeriksaan wajib belum selesai.", "membagi tugas dan mempertahankan pemeriksaan yang diwajibkan", ["melewati pemeriksaan", "mengacak pemeriksaan", "menutup semua layanan", "mengubah status agar target tercapai"], "menyeimbangkan produktivitas dengan kualitas dan kepatuhan"],
  ["Pemohon memiliki hambatan akses di loket.", "menyediakan akomodasi yang wajar dan mengonfirmasi keputusan pemohon", ["meminta pulang", "mengisi tanpa konfirmasi", "menyuruh mencari bantuan sendiri", "menunda tanpa informasi"], "memberi akses tanpa menghilangkan otonomi pemohon"],
  ["Anda salah memasukkan nomor dokumen.", "mengakui, memperbaiki melalui prosedur, dan memberi tahu pihak terdampak", ["menunggu jika ada yang sadar", "mengubah arsip tanpa jejak", "menyalahkan sistem", "menghapus dokumen"], "memulihkan kesalahan secara terlacak"],
  ["Pemohon meminta kepastian hasil sebelum verifikasi selesai.", "menjelaskan tahap yang sudah dan belum selesai tanpa menjanjikan hasil", ["menjanjikan agar tenang", "menebak hasil", "menolak semua informasi", "meminta bertanya ke pejabat"], "memberikan informasi proses yang jujur"],
  ["Dokumen tercetak tertinggal di printer bersama.", "mengamankan dokumen dan mengembalikannya melalui kanal yang tepat", ["membaca isinya", "memotret", "membiarkan", "membuang"], "melindungi informasi yang mungkin sensitif"],
  ["Kritik warga disampaikan dengan bahasa keras di ruang publik.", "menjawab dengan empati dan mengarahkan ke kanal penanganan yang terlacak", ["membalas sinis", "membuka data pemohon", "menghapus komentar", "mengajak berdebat"], "menjaga privasi dan membuka jalur penyelesaian"],
];

export const TKP_WEIGHTS = "2143 4312 3124 1342 2134 1423 2413 3421 1423 2431 1432 4321 2134 3142 4132".split(" ");

function makeTkp(level, setNumber, index) {
  const theme = TKP_THEMES[index % TKP_THEMES.length];
  const variant = ["pada awal jam layanan", "saat pergantian petugas", "ketika tenggat semakin dekat"][(Math.floor(index / TKP_THEMES.length) + setNumber) % 3];
  const context = CONTEXTS[(setNumber + index) % CONTEXTS.length];
  const levelFrame = level === 3 ? "skenario layanan dasar" : level === 4 ? "skenario lintas unit" : "skenario kompleks";
  const { ordered, correctId } = rotatedOptions(theme[1], theme[2], (index + setNumber) % 5, TKP_LETTERS);
  const options = ordered.map((text, optionIndex) => ({ id: TKP_LETTERS[optionIndex], text }));
  // Bobot mengikuti ISI opsi (terbaik = 5), bukan posisi huruf setelah diputar.
  const weights = TKP_WEIGHTS[index % TKP_THEMES.length];
  const scoreByText = new Map([[theme[1], 5], ...theme[2].map((text, i) => [text, Number(weights[i])])]);
  const optionScores = Object.fromEntries(options.map((option) => [option.id, scoreByText.get(option.text)]));
  const id = `TRY-L${level}-S${String(setNumber).padStart(2, "0")}-TKP-${String(index + 1).padStart(2, "0")}`;
  return {
    ...baseQuestion({
    id, sourceQuestionId: `editorial-expansion-l${level}-s${setNumber}-tkp-${index + 1}`,
    category: "TKP", subcategory: "Pelayanan publik dan integritas", competencyId: "tkp-pelayanan-integritas", difficulty: level,
      question: `${theme[0]} Anda bertugas dalam ${levelFrame} dengan fokus ${setFocus(level, setNumber)} di ${context}, ${variant}. Apa tindakan Anda?`, options,
    explanation: `Opsi ${correctId} paling kuat karena ${theme[3]}; tindakan utamanya adalah ${theme[1]}.`, estimatedTimeSeconds: level >= 5 ? 100 : 80,
    }),
    optionScores,
  };
}

function buildSet(level, setNumber) {
  const questions = [
    ...Array.from({ length: BLUEPRINT.TWK }, (_, index) => makeTwk(level, setNumber, index)),
    ...Array.from({ length: BLUEPRINT.TIU }, (_, index) => makeTiu(level, setNumber, index)),
    ...Array.from({ length: BLUEPRINT.TKP }, (_, index) => makeTkp(level, setNumber, index)),
  ];
  return {
    schemaVersion: "1.0", setId: `tryout-skd-l${level}-s${String(setNumber).padStart(2, "0")}`,
    title: `Tryout SKD Level ${level} Set ${String(setNumber).padStart(2, "0")}`,
    examType: "tryout-skd", level, status: "DRAFT", version: 2,
    sourceIds: [`editorial-bank-expansion-l${level}-s${setNumber}`], blueprint: { ...BLUEPRINT },
    questionCount: questions.length, questions,
  };
}

export function authorExpansionSets() {
  mkdirSync(OUT_DIR, { recursive: true });
  const sets = SET_PLAN.map(([level, setNumber]) => buildSet(level, setNumber));
  for (const set of sets) writeFileSync(join(OUT_DIR, `${set.setId}.json`), JSON.stringify(set, null, 1), "utf8");
  return sets;
}

export function main() {
  const sets = authorExpansionSets();
  console.log(`author-tryout-expansion: ${sets.length} set editorial ditulis (${sets.map((set) => set.setId).join(", ")})`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
