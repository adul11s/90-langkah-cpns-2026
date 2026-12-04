/**
 * Generator set tryout canonical dari soal harian VALIDATED
 * (spec docs/superpowers/specs/2026-12-04-tryout-design.md).
 * Set = snapshot soal (bukan referensi), blueprint real 30/35/45,
 * ID tidak diulang antar set, level = mode difficulty 110 soal.
 * Jumlah set = min per kategori — konten kurang berarti set lebih sedikit.
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

const BLUEPRINT = { TWK: 30, TIU: 35, TKP: 45 };
const CATEGORIES = ["TWK", "TIU", "TKP"];
const READY = new Set(["VALIDATED"]);

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function collectValidatedSkd(curriculumDir) {
  const pool = { TWK: [], TIU: [], TKP: [] };
  const dir = join(curriculumDir);
  if (!existsSync(dir)) return pool;
  for (const name of readdirSync(dir).sort()) {
    if (!/^day-\d{3}$/.test(name)) continue;
    const practicePath = join(dir, name, "practice.json");
    if (!existsSync(practicePath)) continue;
    let practice;
    try {
      practice = readJson(practicePath);
    } catch {
      continue;
    }
    for (const mode of ["guided", "independent", "diagnostic"]) {
      for (const q of practice[mode] ?? []) {
        if (!READY.has(q.status) || !CATEGORIES.includes(q.category)) continue;
        if (q.category === "TKP") {
          if (!q.optionScores || q.options.some((o) => !(o.id in q.optionScores))) continue;
        } else if (!q.correctOptionId) continue;
        if (typeof q.explanation !== "string" || q.explanation.trim() === "") continue;
        pool[q.category].push(q);
      }
    }
  }
  for (const category of CATEGORIES) {
    pool[category].sort((a, b) => b.difficulty - a.difficulty || a.id.localeCompare(b.id));
  }
  return pool;
}

function modeDifficulty(questions) {
  const counts = new Map();
  for (const q of questions) counts.set(q.difficulty, (counts.get(q.difficulty) ?? 0) + 1);
  let best = null;
  for (const [difficulty, count] of [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])) {
    if (best === null || count > counts.get(best)) best = difficulty;
  }
  return Math.min(5, Math.max(1, best ?? 1));
}

function chunkToBlueprint(questions, size) {
  const chunks = [];
  for (let i = 0; i + size <= questions.length; i += size) {
    chunks.push(questions.slice(i, i + size));
  }
  return chunks;
}

/**
 * Bangun set tryout. Snapshot soal diberi `sourceQuestionId` provenance;
 * snapshot tidak berubah ketika konten harian berubah versi.
 */
export function buildTryoutSets({ curriculumDir, outDir }) {
  const pool = collectValidatedSkd(curriculumDir);
  const chunks = {
    TWK: chunkToBlueprint(pool.TWK, BLUEPRINT.TWK),
    TIU: chunkToBlueprint(pool.TIU, BLUEPRINT.TIU),
    TKP: chunkToBlueprint(pool.TKP, BLUEPRINT.TKP),
  };
  const setCount = Math.min(...CATEGORIES.map((c) => chunks[c].length));

  const sets = [];
  const seqByLevel = new Map();
  for (let index = 0; index < setCount; index += 1) {
    const questions = [];
    for (const category of CATEGORIES) {
      for (const source of chunks[category][index]) {
        questions.push({ ...source, sourceQuestionId: source.id });
      }
    }
    const level = modeDifficulty(questions);
    const seq = (seqByLevel.get(level) ?? 0) + 1;
    seqByLevel.set(level, seq);
    const setId = `tryout-skd-l${level}-s${String(seq).padStart(2, "0")}`;
    const set = {
      schemaVersion: "1.0",
      setId,
      title: `Tryout SKD Level ${level} Set ${String(seq).padStart(2, "0")}`,
      examType: "tryout-skd",
      level,
      status: "VALIDATED",
      version: 1,
      sourceIds: ["curriculum-harian-validasi"],
      blueprint: { ...BLUEPRINT },
      questionCount: questions.length,
      questions,
    };
    sets.push(set);
  }

  mkdirSync(join(outDir, "sets"), { recursive: true });
  for (const set of sets) {
    writeFileSync(join(outDir, "sets", `${set.setId}.json`), JSON.stringify(set));
  }
  const manifest = {
    schemaVersion: "1.0",
    examType: "tryout-skd",
    sets: sets.map((set) => ({
      setId: set.setId,
      title: set.title,
      level: set.level,
      status: set.status,
      version: set.version,
      blueprint: set.blueprint,
      questionCount: set.questionCount,
      file: `sets/${set.setId}.json`,
    })),
  };
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest));
  return { sets, manifest };
}

export function main() {
  const curriculumDir = join(REPO_ROOT, "curriculum");
  const outDir = join(curriculumDir, "tryouts");
  const { sets } = buildTryoutSets({ curriculumDir, outDir });
  console.log(`generate-tryout-sets: ${sets.length} set VALIDATED ditulis ke curriculum/tryouts/`);
  if (sets.length === 0) {
    console.log("Tidak ada set yang dapat dibangun — konten VALIDATED belum cukup untuk blueprint.");
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
