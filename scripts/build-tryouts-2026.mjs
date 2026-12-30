/**
 * Merakit latihan harian dan tryout menurut kisi-kisi KepmenPANRB 674/2026.
 *
 * - TIU semua set: dibuat generator (kunci dihitung), termasuk induktif, analitis, figural bergambar.
 * - TWK L1-S02, L4-S01, L5-S01: bank baru. L3-S02, L4-S02: soal harian yang belum pernah dipakai.
 * - TKP: bobot mengikuti isi opsi. Hari 42–59: TIU baru, TWK/TKP pengulangan dari Hari 3–38.
 *
 * Aman dijalankan berulang (seed tetap): `npm run generate-tryouts`.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { LETTERS, fingerprint, makeTiu, rngFrom, shuffle } from "./content/tiu-generator.mjs";
import { TWK_L1, TWK_L4, TWK_L5 } from "./content/bank-twk-2026.mjs";
import { TKP_2026 } from "./content/bank-tkp-2026.mjs";
import { DISTRACTORS } from "./content/twk-distractors.mjs";
import { TKP_THEMES, TKP_WEIGHTS } from "./author-tryout-expansion.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CUR = join(ROOT, "curriculum");
const SETS = join(CUR, "tryouts", "sets");
const MODES = ["guided", "independent", "diagnostic"];
const BLUEPRINT = { TWK: 30, TIU: 35, TKP: 45 };
const VERSION = 2;
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const write = (path, data) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, "utf8");
const dayDir = (day) => join(CUR, `day-${String(day).padStart(3, "0")}`);
const pad = (n) => String(n).padStart(2, "0");

/** Susunan TIU per 35 soal. Kisi-kisi resmi tidak menyebut jumlah per subtopik; pembagian ini pilihan penyusun. */
const TIU_MIX = { silogisme: 5, induktif: 4, analitis: 4, hitung: 5, deret: 4, banding: 4, cerita: 5, serial: 1, analogi: 1, matriks: 2 };
const seen = new Set();

function tiuList(kinds, level, prefix, source) {
  return kinds.map((kind, i) => makeTiu({ kind, level: typeof level === "function" ? level(i) : level, seed: `2026:${prefix}:${i}`, id: `${prefix}${pad(i + 1)}`, seen, sourceReference: source }));
}

/* ---------- Latihan harian ---------- */
const BAD = /imbalan|menghapus|memalsu|bocor|menyebarkan|rahasia ke|uang/i;
function patchDaily() {
  for (let day = 1; day <= 40; day += 1) {
    const path = join(dayDir(day), "practice.json");
    const practice = read(path);
    let changed = false;
    for (const mode of MODES) for (const q of practice[mode]) {
      const wrong = DISTRACTORS[q.id];
      if (wrong) {
        const next = [...wrong];
        const options = q.options.map((o) => (o.id === q.correctOptionId ? o : { ...o, text: next.shift() }));
        if (JSON.stringify(options) !== JSON.stringify(q.options)) { q.options = options; q.version += 1; delete q.optionExplanations; changed = true; }
      }
      if (q.category === "TKP") for (const o of q.options) {
        // Pelanggaran integritas tidak boleh bernilai tengah.
        const bribe = /imbalan/i.test(o.text) && !/menolak|tanpa imbalan|tidak/i.test(o.text);
        if (bribe && q.optionScores[o.id] > 1 && q.optionScores[o.id] < 5) { q.optionScores[o.id] = 1; q.version += 1; changed = true; }
        else if (q.optionScores[o.id] > 2 && q.optionScores[o.id] < 5 && BAD.test(o.text) && !/menolak|melapor|tidak/i.test(o.text)) { q.optionScores[o.id] = 1; q.version += 1; changed = true; }
      }
    }
    if (changed) write(path, practice);
  }
}

const bare = (text) => text.replace(/^(\[[^\]]+\]|(Latihan terbimbing|Latihan mandiri|Diagnostik) \d+:)\s*/i, "").trim();
function reviewPool(category) {
  const texts = new Set(), out = [];
  for (let day = 3; day <= 38; day += 1) for (const mode of MODES) for (const q of read(join(dayDir(day), "practice.json"))[mode]) {
    if (q.category !== category || q.status !== "VALIDATED") continue;
    if (category === "TKP" && (day >= 31 && day <= 34 || day === 14)) continue; // soal cara belajar, bukan TKP
    // Soal yang bergantung pada bacaan hari itu tidak dapat berdiri sendiri.
    if (/\bR\d\b|rujukan|kartu|catatan|kedua sumber|[a-z] \d{1,2}(\.|,|\?|$)/i.test(q.question)) continue;
    const key = bare(q.question).toLowerCase();
    if (texts.has(key)) continue;
    texts.add(key);
    out.push(q);
  }
  return shuffle(rngFrom(`2026:review:${category}`), out);
}

const N = (counts) => Object.entries(counts).flatMap(([k, n]) => Array(n).fill(k));
const MIX10 = { silogisme: 2, induktif: 1, analitis: 1, hitung: 1, deret: 1, banding: 1, cerita: 1, serial: 1, matriks: 1 };
/** hari → [TIU per jenis, jumlah TWK, jumlah TKP, level] (total 30 soal) */
const DAY_PLAN = {
  42: [{ hitung: 12, deret: 9, banding: 9 }, 0, 0, 3], 43: [{}, 30, 0, 0], 45: [MIX10, 8, 12, 3], 46: [MIX10, 8, 12, 2],
  47: [{ cerita: 15, hitung: 5, deret: 5, banding: 5 }, 0, 0, 3], 48: [{ silogisme: 12, induktif: 9, analitis: 9 }, 0, 0, 3],
  49: [{}, 30, 0, 0], 50: [{}, 0, 30, 0], 51: [MIX10, 8, 12, 3], 52: [MIX10, 8, 12, 4], 53: [MIX10, 8, 12, 4], 54: [MIX10, 8, 12, 3],
  55: [MIX10, 8, 12, 4], 56: [{}, 30, 0, 0], 57: [{ silogisme: 4, induktif: 3, analitis: 3, hitung: 4, deret: 4, banding: 4, cerita: 4, serial: 1, analogi: 1, matriks: 2 }, 0, 0, 4],
  58: [{}, 0, 30, 0], 59: [MIX10, 8, 12, 5],
  19: [{ induktif: 30 }, 0, 0, (i) => (i < 10 ? 2 : i < 20 ? 3 : 4)], 21: [{ serial: 10, analogi: 10, matriks: 10 }, 0, 0, (i) => 1 + (i % 4)],
};

function buildDays() {
  const pool = { TWK: reviewPool("TWK"), TKP: reviewPool("TKP") };
  for (const [key, [kinds, twk, tkp, level]] of Object.entries(DAY_PLAN)) {
    const day = Number(key), dir = dayDir(day), tag = `D${String(day).padStart(3, "0")}`, source = `curriculum/day-${String(day).padStart(3, "0")}/lesson.md`;
    const take = (category, n) => {
      if (pool[category].length < n) throw new Error(`Soal pengulangan ${category} kurang untuk hari ${day}`);
      return pool[category].splice(0, n).map((q) => ({ ...q, question: bare(q.question), reviewOf: q.id, sourceQuestionId: q.id }));
    };
    const all = [...tiuList(N(kinds), level, `${tag}-N`, source), ...take("TWK", twk), ...take("TKP", tkp)];
    if (all.length !== 30) throw new Error(`Hari ${day}: ${all.length} soal, seharusnya 30`);
    const mixed = shuffle(rngFrom(`2026:day:${day}`), all);
    const path = join(dir, "practice.json"), practice = read(path);
    MODES.forEach((mode, m) => {
      practice[mode] = mixed.slice(m * 10, m * 10 + 10).map((q, i) => ({ ...q, id: `${tag}-${["GD", "IN", "DG"][m]}-${pad(i + 1)}`, version: 2, source, sourceReference: q.reviewOf ? q.sourceReference : source }));
    });
    write(path, practice);
    if (day === 19 || day === 21) {
      const ex = join(dir, "examples.json"), examples = read(ex);
      examples.questions = tiuList(day === 19 ? Array(5).fill("induktif") : ["serial", "serial", "analogi", "analogi", "matriks"], 2, `${tag}-EX-`, source);
      write(ex, examples);
    }
    const metaPath = join(dir, "metadata.json"), meta = read(metaPath);
    meta.questionCounts = { ...meta.questionCounts, guided: 10, independent: 10, diagnostic: 10 };
    write(metaPath, meta);
  }
  // Hari 34: bagian figural memakai gambar.
  const path = join(dayDir(34), "practice.json"), practice = read(path), kinds = ["matriks", "serial", "matriks", "analogi"];
  let i = 0;
  for (const mode of MODES) practice[mode] = practice[mode].map((q) => (q.competencyId !== "tiu-figural" ? q : { ...makeTiu({ kind: kinds[i % 4], level: 4 + (i % 2), seed: `2026:D034:${i++}`, id: q.id, seen, sourceReference: "curriculum/day-034/lesson.md" }), version: 2 }));
  write(path, practice);
}

/* ---------- Tryout ---------- */
function twkFromBank(bank, level, prefix) {
  return bank.map(([comp, question, correct, w1, w2, w3, w4, why], i) => {
    const id = `${prefix}${pad(i + 1)}`, texts = shuffle(rngFrom(`2026:${id}`), [correct, w1, w2, w3, w4]);
    return { schemaVersion: "1.0", id, sourceQuestionId: id, version: 1, category: "TWK", subcategory: "Wawasan kebangsaan", competencyId: comp, difficulty: level, question,
      options: texts.map((text, k) => ({ id: LETTERS[k], text })), correctOptionId: LETTERS[texts.indexOf(correct)], explanation: why, solutionSteps: [why], hints: [],
      estimatedTimeSeconds: 50, sourceType: "original-practice", sourceReference: "scripts/content/bank-twk-2026.mjs", media: [], status: "VALIDATED" };
  });
}
function tkpItem(id, comp, question, scored, why, level, source) {
  const list = shuffle(rngFrom(`2026:${id}`), scored);
  return { schemaVersion: "1.0", id, sourceQuestionId: id, version: 1, category: "TKP", subcategory: "Situasional", competencyId: comp, difficulty: level, question,
    options: list.map(([text], k) => ({ id: LETTERS[k], text })), optionScores: Object.fromEntries(list.map(([, score], k) => [LETTERS[k], score])),
    explanation: why, solutionSteps: [why], hints: [], estimatedTimeSeconds: 45, sourceType: "original-practice", sourceReference: source, media: [], status: "VALIDATED" };
}
function buildSets() {
  const daily = new Map();
  for (let day = 1; day <= 40; day += 1) for (const mode of MODES) for (const q of read(join(dayDir(day), "practice.json"))[mode]) daily.set(q.id, q);
  const file = (id) => join(SETS, `tryout-skd-${id}.json`);
  const base = ["l1-s01", "l1-s02", "l2-s01", "l2-s02", "l2-s03", "l3-s01", "l4-s01", "l5-s01"];
  const refresh = (q) => (daily.has(q.sourceQuestionId) ? { ...daily.get(q.sourceQuestionId), id: q.id, sourceQuestionId: q.sourceQuestionId } : q);
  const parts = Object.fromEntries(base.map((id) => { const set = read(file(id)); return [id, { level: set.level, sourceIds: set.sourceIds, TWK: set.questions.filter((q) => q.category === "TWK").map(refresh), TKP: set.questions.filter((q) => q.category === "TKP").map(refresh) }]; }));
  parts["l1-s02"].TWK = twkFromBank(TWK_L1, 1, "T26-L1S02-TWK-");
  parts["l4-s01"].TWK = twkFromBank(TWK_L4, 4, "T26-L4S01-TWK-");
  parts["l5-s01"].TWK = twkFromBank(TWK_L5, 5, "T26-L5S01-TWK-");

  const used = new Set(Object.values(parts).flatMap((p) => [...p.TWK, ...p.TKP]).map((q) => q.sourceQuestionId));
  const free = [...daily.values()].filter((q) => !used.has(q.id) && q.status === "VALIDATED");
  const twk = shuffle(rngFrom("2026:newsets:twk"), free.filter((q) => /^D02[234]-/.test(q.id) && !/ 3[45] adalah| 35 /.test(q.question)));
  const src = "scripts/content/bank-tkp-2026.mjs";
  const fresh = TKP_2026.map(([comp, situation, ...rest], i) => tkpItem(`T26-TKP-${pad(i + 1)}`, comp, `${situation} Apa yang Anda lakukan?`, rest.slice(0, 5).map((text, k) => [text, 5 - k]), rest[5], 3, src));
  const themes = TKP_THEMES.map(([situation, best, wrong, why], i) => tkpItem(`T26-TKPT-${pad(i + 1)}`, "tkp-layanan", `${situation} Apa tindakan Anda?`, [[best, 5], ...wrong.map((text, k) => [text, Number(TKP_WEIGHTS[i][k])])], `Pilihan terbaik ${why}.`, 3, "scripts/author-tryout-expansion.mjs"))
    .filter((q) => !Object.values(parts).some((p) => p.TKP.some((old) => old.question === q.question)));
  const rest = shuffle(rngFrom("2026:newsets:tkp"), [...themes, ...free.filter((q) => q.category === "TKP" && /^D03[678]-/.test(q.id)).map((q) => ({ ...q, sourceQuestionId: q.id }))]);
  if (twk.length < 60 || rest.length + fresh.length < 90) throw new Error(`Bank set baru kurang: TWK ${twk.length}, TKP ${rest.length + fresh.length}`);
  const tkp = [fresh.filter((_, i) => i % 2 === 0), fresh.filter((_, i) => i % 2 === 1)];
  ["l3-s02", "l4-s02"].forEach((id, k) => {
    parts[id] = { level: 3 + k, sourceIds: ["editorial-bank-2026"], TWK: twk.slice(k * 30, k * 30 + 30).map((q) => ({ ...q, sourceQuestionId: q.id })), TKP: [...tkp[k], ...rest.splice(0, 45 - tkp[k].length)] };
  });

  for (const [id, part] of Object.entries(parts)) {
    const [, l, s] = /l(\d)-s(\d+)/.exec(id), prefix = `T26-L${l}S${s}-TIU-`;
    const tiu = tiuList(N(TIU_MIX), part.level, prefix, "scripts/content/tiu-generator.mjs").map((q) => ({ ...q, sourceQuestionId: q.id }));
    const questions = [...part.TWK, ...tiu, ...part.TKP];
    write(file(id), { schemaVersion: "1.0", setId: `tryout-skd-${id}`, title: `Tryout SKD Level ${l} Set ${s}`, examType: "tryout-skd", level: part.level, status: "VALIDATED", version: VERSION, sourceIds: part.sourceIds, blueprint: BLUEPRINT, questionCount: questions.length, questions });
  }
  const sets = readdirSync(SETS).filter((name) => name.endsWith(".json")).sort().map((name) => { const set = read(join(SETS, name)); return { setId: set.setId, title: set.title, level: set.level, status: set.status, version: set.version, blueprint: set.blueprint, questionCount: set.questionCount, file: `sets/${name}` }; });
  write(join(CUR, "tryouts", "manifest.json"), { schemaVersion: "1.0", examType: "tryout-skd", sets });
  return sets;
}

export function main() {
  patchDaily();
  // Soal harian lama ikut dicatat agar generator tidak membuat soal yang sama.
  for (let day = 1; day <= 40; day += 1) if (day !== 19 && day !== 21) for (const mode of MODES) for (const q of read(join(dayDir(day), "practice.json"))[mode]) if (!q.media?.length) seen.add(fingerprint(q));
  buildDays();
  const sets = buildSets();
  console.log(`build-tryouts-2026: ${sets.filter((s) => s.status === "VALIDATED").length} set tayang, ${sets.filter((s) => s.status !== "VALIDATED").length} DRAFT.`);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
