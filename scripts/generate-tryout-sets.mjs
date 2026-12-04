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
  const seenIds = new Set();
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
        if (seenIds.has(q.id)) continue; // ID harus unik; duplikat sumber diabaikan (first wins)
        if (q.category === "TKP") {
          if (!q.optionScores || q.options.some((o) => !(o.id in q.optionScores))) continue;
        } else if (!q.correctOptionId) continue;
        if (typeof q.explanation !== "string" || q.explanation.trim() === "") continue;
        seenIds.add(q.id);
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
/**
 * Bangun set tryout. Skema: set murni per bucket difficulty (level = bucket),
 * lalu set campuran dari sisa soal. Snapshot diberi `sourceQuestionId`.
 * Set editorial di folder (DRAFT maupun snapshot VALIDATED) dipertahankan.
 */
export function buildTryoutSets({ curriculumDir, outDir }) {
  const pool = collectValidatedSkd(curriculumDir);

  const takeChunk = (category, difficulty, size) => {
    const bucket = pool[category].filter((q) => q.difficulty === difficulty);
    if (bucket.length < size) return null;
    const chunk = bucket.slice(0, size);
    const ids = new Set(chunk.map((q) => q.id));
    pool[category] = pool[category].filter((q) => !ids.has(q.id));
    return chunk;
  };

  const sets = [];
  const seqByLevel = new Map();
  const pushSet = (level, questions) => {
    const seq = (seqByLevel.get(level) ?? 0) + 1;
    seqByLevel.set(level, seq);
    const setId = `tryout-skd-l${level}-s${String(seq).padStart(2, "0")}`;
    sets.push({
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
      questions: questions.map((source) => ({ ...source, sourceQuestionId: source.id })),
    });
  };

  // Set murni per difficulty: hanya level yang ketiga kategorinya cukup.
  for (let difficulty = 5; difficulty >= 1; difficulty -= 1) {
    let pureSets = Infinity;
    for (const category of CATEGORIES) {
      const available = pool[category].filter((q) => q.difficulty === difficulty).length;
      pureSets = Math.min(pureSets, Math.floor(available / BLUEPRINT[category]));
    }
    for (let i = 0; i < pureSets; i += 1) {
      const questions = [];
      for (const category of CATEGORIES) {
        const chunk = takeChunk(category, difficulty, BLUEPRINT[category]);
        if (chunk === null) break;
        questions.push(...chunk);
      }
      if (questions.length === 110) pushSet(difficulty, questions);
    }
  }

  // Set campuran dari sisa soal (urut difficulty desc, id asc).
  const mixedChunks = {
    TWK: chunkToBlueprint(pool.TWK, BLUEPRINT.TWK),
    TIU: chunkToBlueprint(pool.TIU, BLUEPRINT.TIU),
    TKP: chunkToBlueprint(pool.TKP, BLUEPRINT.TKP),
  };
  const mixedCount = Math.min(...CATEGORIES.map((c) => mixedChunks[c].length));
  for (let index = 0; index < mixedCount; index += 1) {
    const questions = [];
    for (const category of CATEGORIES) {
      questions.push(...mixedChunks[category][index]);
    }
    pushSet(modeDifficulty(questions), questions);
  }

  // Set editorial buatan manusia dipertahankan, termasuk snapshot VALIDATED
  // yang sourceIds-nya diawali editorial-bank. Set VALIDATED hasil generator
  // harian tetap regenerable agar tidak menjadi snapshot basi.
  const generatedIds = new Set(sets.map((s) => s.setId));
  const existingDir = join(outDir, "sets");
  if (existsSync(existingDir)) {
    for (const name of readdirSync(existingDir).sort()) {
      if (!name.endsWith(".json")) continue;
      try {
        const existing = readJson(join(existingDir, name));
        const isEditorial = Array.isArray(existing.sourceIds) && existing.sourceIds.some(
          (sourceId) => typeof sourceId === "string" && sourceId.startsWith("editorial-bank")
        );
        if (!isEditorial && existing.status !== "DRAFT") continue;
        if (generatedIds.has(existing.setId)) continue;
        sets.push(existing);
      } catch {
        // File rusak dibiarkan; validator akan melaporkan.
      }
    }
  }

  mkdirSync(join(outDir, "sets"), { recursive: true });
  for (const set of sets) {
    writeFileSync(join(outDir, "sets", `${set.setId}.json`), JSON.stringify(set));
  }
  const manifest = {
    schemaVersion: "1.0",
    examType: "tryout-skd",
    sets: sets
      .sort((a, b) => a.level - b.level || a.setId.localeCompare(b.setId))
      .map((set) => ({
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
