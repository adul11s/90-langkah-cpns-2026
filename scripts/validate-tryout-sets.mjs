/**
 * Validator set tryout — gate 1–6 spec (blueprint, ID/teks unik lintas set,
 * kunci/bobot, pembahasan, difficulty, status). Exit 1 bila gagal.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

const BLUEPRINT = { TWK: 30, TIU: 35, TKP: 45 };
const CATEGORIES = ["TWK", "TIU", "TKP"];

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * Validasi seluruh set di folder tryouts. Memeriksa manifest konsisten
 * dengan isi folder sets.
 */
export function validateTryoutSets({ tryoutsDir }) {
  const errors = [];
  const manifestPath = join(tryoutsDir, "manifest.json");
  const setsDir = join(tryoutsDir, "sets");
  if (!existsSync(manifestPath) || !existsSync(setsDir)) {
    return { ok: false, errors: ["manifest.json atau folder sets tidak ditemukan"] };
  }

  const manifest = readJson(manifestPath);
  const files = readdirSync(setsDir).filter((name) => name.endsWith(".json")).sort();

  if (manifest.sets.length !== files.length) {
    errors.push(`manifest mencatat ${manifest.sets.length} set tetapi folder berisi ${files.length} file`);
  }

  const idsAcrossSets = new Map();
  const textsAcrossSets = new Map();

  for (const file of files) {
    let set;
    try {
      set = readJson(join(setsDir, file));
    } catch (err) {
      errors.push(`JSON rusak pada ${file}: ${err.message}`);
      continue;
    }
    const label = set.setId ?? file;

    if (set.status === "DRAFT") {
      // Set editorial DRAFT boleh parsial — hanya struktur dasar yang diperiksa;
      // blueprint/gate penuh berlaku saat set dinaikkan menjadi VALIDATED.
      if (!Array.isArray(set.questions)) {
        errors.push(`${label}: set DRAFT harus memiliki questions[]`);
      }
      if (set.questions?.length > 0 && (set.blueprint?.TWK !== BLUEPRINT.TWK || set.blueprint?.TIU !== BLUEPRINT.TIU || set.blueprint?.TKP !== BLUEPRINT.TKP)) {
        errors.push(`${label}: blueprint bukan 30/35/45`);
      }
      continue;
    }

    if (set.blueprint.TWK !== BLUEPRINT.TWK || set.blueprint.TIU !== BLUEPRINT.TIU || set.blueprint.TKP !== BLUEPRINT.TKP) {
      errors.push(`${label}: blueprint bukan 30/35/45`);
    }
    const counts = { TWK: 0, TIU: 0, TKP: 0 };
    const ids = new Set();
    const texts = new Set();
    for (const q of set.questions) {
      counts[q.category] = (counts[q.category] ?? 0) + 1;
      if (ids.has(q.id)) errors.push(`${label}: ID soal duplikat ${q.id}`);
      ids.add(q.id);
      // Soal figural memakai kalimat yang sama; pembedanya gambar.
      const fingerprint = q.question.trim().toLowerCase() + (q.media?.length ? JSON.stringify(q.media) : "");
      if (texts.has(fingerprint)) errors.push(`${label}: teks soal duplikat ${q.id}`);
      texts.add(fingerprint);
      if (idsAcrossSets.has(q.id)) {
        errors.push(`ID soal duplikat lintas set: ${q.id} (${idsAcrossSets.get(q.id)} dan ${label})`);
      }
      idsAcrossSets.set(q.id, label);
      if (textsAcrossSets.has(fingerprint)) {
        errors.push(`Teks soal duplikat lintas set: ${q.id}`);
      }
      textsAcrossSets.set(fingerprint, label);

      const optionIds = q.options.map((o) => o.id);
      if (new Set(optionIds).size !== optionIds.length || optionIds.length < 2) {
        errors.push(`${label}: opsi tidak valid pada ${q.id}`);
      }
      const optionTexts = q.options.map((o) => String(o.text ?? "").trim().toLowerCase());
      if (optionTexts.some((text, index) => text === "" || optionTexts.indexOf(text) !== index)) {
        errors.push(`${label}: teks opsi duplikat/kosong pada ${q.id}`);
      }
      if (q.category === "TKP") {
        if (!q.optionScores || optionIds.some((id) => !(id in q.optionScores)) ||
            !Object.values(q.optionScores).every((w) => Number.isInteger(w) && w >= 1 && w <= 5)) {
          errors.push(`${label}: bobot TKP tidak valid pada ${q.id}`);
        } else {
          // Opsi yang disebut terbaik di pembahasan harus benar-benar berbobot tertinggi.
          const named = /^Opsi ([A-E]) paling kuat/.exec(q.explanation ?? "");
          if (named && q.optionScores[named[1]] !== 5) errors.push(`${label}: bobot TKP bertentangan dengan pembahasan pada ${q.id}`);
          if (!Object.values(q.optionScores).includes(5)) errors.push(`${label}: tidak ada opsi berbobot 5 pada ${q.id}`);
        }
      } else if (!q.correctOptionId || !optionIds.includes(q.correctOptionId)) {
        errors.push(`${label}: kunci jawaban tidak valid pada ${q.id}`);
      }
      if (typeof q.explanation !== "string" || q.explanation.trim() === "") {
        errors.push(`${label}: pembahasan kosong pada ${q.id}`);
      }
      if (/undefined|\bNaN\b/.test(JSON.stringify([q.question, q.options, q.explanation]))) {
        errors.push(`${label}: teks rusak (undefined/NaN) pada ${q.id}`);
      }
      if (!Number.isInteger(q.difficulty) || q.difficulty < 1 || q.difficulty > 5) {
        errors.push(`${label}: difficulty tidak valid pada ${q.id}`);
      }
      if (set.status === "VALIDATED" && q.status !== "VALIDATED") {
        errors.push(`${label}: soal ${q.id} bukan VALIDATED pada set VALIDATED`);
      }
      if (q.sourceQuestionId === undefined && set.status === "VALIDATED") {
        errors.push(`${label}: provenance sourceQuestionId hilang pada ${q.id}`);
      }
    }
    for (const category of CATEGORIES) {
      if (counts[category] !== BLUEPRINT[category]) {
        errors.push(`${label}: blueprint dilanggar (${category} ${counts[category]} != ${BLUEPRINT[category]})`);
      }
    }
    if (set.questionCount !== set.questions.length) {
      errors.push(`${label}: questionCount tidak konsisten`);
    }
  }

  return { ok: errors.length === 0, errors };
}

export function main() {
  const result = validateTryoutSets({ tryoutsDir: join(REPO_ROOT, "curriculum", "tryouts") });
  for (const error of result.errors.slice(0, 20)) console.log(`  - ${error}`);
  if (!result.ok) {
    console.log("Validasi set tryout GAGAL.");
    process.exitCode = 1;
  } else {
    console.log(`Validasi set tryout lulus (${readJson(join(REPO_ROOT, "curriculum", "tryouts", "manifest.json")).sets.length} set).`);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
